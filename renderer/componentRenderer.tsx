/**
 * componentRenderer.tsx
 *
 * Renders a single ComponentNode and its children recursively.
 *
 * Gesture handling is fully delegated to useGesture — this file only
 * cares about WHAT to render, not HOW gestures work.
 *
 * Structure per node:
 *
 *   <GestureDetector gesture={gesture}>   ← RNGH v2: handles tap + drag race
 *     <Animated.View animatedStyle={...}> ← Reanimated: smooth drag offset
 *       <NativeView ref={layoutRef}>      ← measures bounds, applies styles
 *         {children}
 *       </NativeView>
 *     </Animated.View>
 *   </GestureDetector>
 */

import { readScrollFlag } from '@/editor/componentNodeTypes';
import React, { memo } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { getNodeStyle } from '@/renderer/nodeStyles';
import { ComponentNode, useComponentNodeStore } from '@/editor/componentNodeStore';
import { useGesture } from '@/renderer/useGesture';

type Props = {
    node: ComponentNode;
    /**
     * When false, renders the node without gestures, selection visuals,
     * or layout reporting. Used for previews (e.g. AI suggestions) so a
     * preview can never select, drag, or corrupt the bounds of live
     * editor nodes that share the same ids.
     */
    interactive?: boolean;
};

function ComponentRendererBase({ node, interactive = true }: Props) {
    return interactive ? <InteractiveNode node={node} /> : <PassiveNode node={node} />;
}

function InteractiveNode({ node }: { node: ComponentNode }) {
    // Every node goes through the same wrapper pipeline:
    // GestureDetector catches taps/long-press drags,
    // Animated.View applies temporary drag movement,
    // and the inner native view reports its real screen bounds.

    // ── Selection / hover state from store ───────────────────────────────────
    const selectedID     = useComponentNodeStore(s => s.selectedID);
    const hoveredParentID = useComponentNodeStore(s => s.hoveredParentID);

    const isSelected   = selectedID === node.id;
    const isDropTarget = (node.type === 'View' || node.type === 'ScrollView') && hoveredParentID === node.id;

    // ── Styles ───────────────────────────────────────────────────────────────
    const s = getNodeStyle(node, isSelected, isDropTarget);

    // ── Gesture + animation (all logic lives in this hook) ───────────────────
    const { gesture, animatedStyle, layoutRef, reportLayout } = useGesture(node);

    // ── Render ───────────────────────────────────────────────────────────────
    //
    // Pattern: GestureDetector → Animated.View (drag offset) → native view (layout)
    //
    // The Animated.View wrapper must be separate from the native view that
    // receives the ref, because Reanimated's animated styles and ref forwarding
    // don't mix cleanly on all RN versions.

    switch (node.type) {
        case 'View':
            return (
                <GestureDetector gesture={gesture}>
                    <Animated.View style={[...s.view, animatedStyle]}>
                        <View ref={layoutRef} onLayout={reportLayout} style={s.viewChildren}>
                            {node.children?.map(child => (
                                <ComponentRenderer key={child.id} node={child} />
                            ))}
                        </View>
                    </Animated.View>
                </GestureDetector>
            );

        case 'ScrollView':
            return (
                <GestureDetector key={node.id} gesture={gesture}>
                    <Animated.View style={[...s.view, animatedStyle]}>
                        <ScrollView
                            ref={layoutRef}
                            onLayout={reportLayout}
                            style={s.scrollView}
                            contentContainerStyle={s.scrollViewContent}
                            nestedScrollEnabled={readScrollFlag(node.style.nestedScrollEnabled)}
                            horizontal={readScrollFlag(node.style.horizontal)}
                            showsVerticalScrollIndicator={readScrollFlag(node.style.showsVerticalScrollIndicator)}
                            showsHorizontalScrollIndicator={readScrollFlag(node.style.showsHorizontalScrollIndicator)}
                            bounces={readScrollFlag(node.style.bounces)}
                        >
                            {node.children?.map((child) => (
                                <ComponentRenderer key={child.id} node={child} />
                            ))}
                        </ScrollView>
                    </Animated.View>
                </GestureDetector>
            );

        case 'Text':
            return (
                <GestureDetector gesture={gesture}>
                    {/* Animated.View wraps the Text so the drag offset applies */}
                    <Animated.View style={animatedStyle}>
                        <Text ref={layoutRef} onLayout={reportLayout} style={s.text}>
                            {node.content}
                        </Text>
                    </Animated.View>
                </GestureDetector>
            );

        case 'Button':
            return (
                <GestureDetector gesture={gesture}>
                    <Animated.View style={[...s.button, animatedStyle]}>
                        <View ref={layoutRef} onLayout={reportLayout}
                              style={{ flex: 1, justifyContent: 'center', alignItems: 'stretch' }}>
                            <Text style={s.buttonLabel}>{node.content}</Text>
                        </View>
                    </Animated.View>
                </GestureDetector>
            );

        case 'Image':
            return (
                <GestureDetector gesture={gesture}>
                    <Animated.View style={[...s.image, animatedStyle]}>
                        <View ref={layoutRef} onLayout={reportLayout} style={{ flex: 1 }}>
                            {node.content ? (
                                <View pointerEvents="none" style={s.imageFill}>
                                    <Image source={{ uri: node.content }} style={s.imageFill} resizeMode={s.imageResizeMode} />
                                </View>
                            ) : (
                                <View pointerEvents="none" style={s.imagePlaceholder}>
                                    <Text style={s.imagePlaceholderIcon}>IMG</Text>
                                </View>
                            )}
                        </View>
                    </Animated.View>
                </GestureDetector>
            );
    }
}

const ComponentRenderer = memo(ComponentRendererBase);
export default ComponentRenderer;

/**
 * PassiveNode mirrors the visual output of ComponentRendererBase with
 * plain views: no GestureDetector, no drag state, no layout reporting,
 * no selection ring. It applies the exact same styles as the interactive
 * renderer (no preview-only overrides), so AI previews lay out identically
 * to the live canvas — including flex stretching of top-level nodes.
 * Recurses into itself so whole subtrees stay passive.
 */
function PassiveNode({ node }: { node: ComponentNode }) {
    const s = getNodeStyle(node, false, false);

    switch (node.type) {
        case 'View':
            return (
                <View style={s.view}>
                    <View style={s.viewChildren}>
                        {node.children?.map((child) => (
                            <PassiveNode key={child.id} node={child} />
                        ))}
                    </View>
                </View>
            );

        case 'ScrollView':
            return (
                <View style={s.view}>
                    <ScrollView
                        style={s.scrollView}
                        contentContainerStyle={s.scrollViewContent}
                        nestedScrollEnabled={readScrollFlag(node.style.nestedScrollEnabled)}
                        horizontal={readScrollFlag(node.style.horizontal)}
                        showsVerticalScrollIndicator={readScrollFlag(node.style.showsVerticalScrollIndicator)}
                        showsHorizontalScrollIndicator={readScrollFlag(node.style.showsHorizontalScrollIndicator)}
                        bounces={readScrollFlag(node.style.bounces)}
                    >
                        {node.children?.map((child) => (
                            <PassiveNode key={child.id} node={child} />
                        ))}
                    </ScrollView>
                </View>
            );

        case 'Text':
            return (
                <View>
                    <Text style={s.text}>{node.content}</Text>
                </View>
            );

        case 'Button':
            return (
                <View style={s.button}>
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'stretch' }}>
                        <Text style={s.buttonLabel}>{node.content}</Text>
                    </View>
                </View>
            );

        case 'Image':
            return (
                <View style={s.image}>
                    <View style={{ flex: 1 }}>
                        {node.content ? (
                            <View pointerEvents="none" style={s.imageFill}>
                                <Image source={{ uri: node.content }} style={s.imageFill} resizeMode={s.imageResizeMode} />
                            </View>
                        ) : (
                            <View pointerEvents="none" style={s.imagePlaceholder}>
                                <Text style={s.imagePlaceholderIcon}>IMG</Text>
                            </View>
                        )}
                    </View>
                </View>
            );
    }
}


/* TLDR;
*   when the component first renders it will trigger the onLayout property and do the reportLayout function
*   reportLayout() = this saves the x and y as well as width and height of the component to the layoutBounds
*
*   layoutBounds is an array of objects in which all of the components coordinates are mapped. this is done to be
*   used when detecting the most suitable parent when dragging a component
*
*   next thing that will happen is when a user triggers an gesture event. the gesture logic will be used
*   by the gesture detector to receive gesture and on what to do on that gesture. you can the logic on
*   use useGesture.ts
*   <GestureDetector gesture={gesture}>
*
*   drag-and-drop data flow:
*   1. reportLayout stores absolute bounds for each node in the zustand store
*   2. useGesture.ts updates drag translation and calls previewDropTarget(...)
*   3. previewDropTarget(...) checks layoutBounds to find the deepest valid View
*   4. dropNodeIntoParent(...) removes the node from the old branch and appends it to the new parent
* */
