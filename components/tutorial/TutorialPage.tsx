import { Fragment, useState } from 'react';
import { Image, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { colors, floating } from '@/constants/theme';
import type { TutorialStep } from './tutorialSteps';

// shortcut: every capture comes from one 1080×2400 emulator, so the aspect is fixed; read the asset size if a new device is shot.
const IMAGE_ASPECT = 2400 / 1080;
const BADGE = 24;

type Box = { width: number; height: number };

// Where the screenshot lands inside its box once scaled to fit (resizeMode contain).
function fitRect(box: Box) {
    if (box.width <= 0 || box.height <= 0) return null;
    const width = Math.min(box.width, box.height / IMAGE_ASPECT);
    const height = width * IMAGE_ASPECT;
    return { left: (box.width - width) / 2, top: (box.height - height) / 2, width, height };
}

type Props = {
    step: TutorialStep;
    width: number;
    height: number;
};

export function TutorialPage({ step, width, height }: Props) {
    const [imageBox, setImageBox] = useState<Box>({ width: 0, height: 0 });
    const rect = fitRect(imageBox);
    const label = [step.title, step.caption, ...step.callouts.map((c) => `${c.n}, ${c.text}`)].join('. ');

    const handleImageLayout = (event: LayoutChangeEvent) => {
        const { width: w, height: h } = event.nativeEvent.layout;
        setImageBox((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };

    return (
        <View style={[styles.page, { width, height }]} accessible accessibilityLabel={label}>
            <Text style={styles.title}>{step.title}</Text>
            <View style={styles.imageBox} onLayout={handleImageLayout}>
                {rect && (
                    <View style={{ position: 'absolute', left: rect.left, top: rect.top, width: rect.width, height: rect.height }}>
                        <Image
                            source={step.image}
                            style={styles.image}
                            resizeMode="contain"
                            fadeDuration={0}
                            importantForAccessibility="no-hide-descendants"
                            accessibilityElementsHidden
                        />
                        {step.callouts.map((c) => {
                            const px = c.x * rect.width;
                            const py = c.y * rect.height;
                            const offset = BADGE / 2 + 8;
                            return (
                                <Fragment key={c.n}>
                                    <View pointerEvents="none" style={[styles.badge, { left: px - BADGE / 2, top: py - BADGE / 2 }]}>
                                        <Text style={styles.badgeText}>{c.n}</Text>
                                    </View>
                                    <View
                                        pointerEvents="none"
                                        style={[
                                            styles.card,
                                            { top: py - 12 },
                                            c.side === 'right'
                                                ? { left: px + offset }
                                                : { right: rect.width - px + offset },
                                        ]}
                                    >
                                        <Text style={styles.cardText}>{c.text}</Text>
                                    </View>
                                </Fragment>
                            );
                        })}
                    </View>
                )}
            </View>
            <Text style={styles.caption}>{step.caption}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    page: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    title: {
        color: colors.text,
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: -0.2,
        paddingBottom: 12,
    },
    imageBox: {
        flex: 1,
        width: '100%',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    badge: {
        position: 'absolute',
        width: BADGE,
        height: BADGE,
        borderRadius: BADGE / 2,
        backgroundColor: colors.text,
        borderWidth: 2,
        borderColor: colors.bg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeText: {
        color: colors.bg,
        fontSize: 12,
        fontWeight: '700',
    },
    card: {
        position: 'absolute',
        maxWidth: '62%',
        backgroundColor: colors.bg,
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 6,
        ...floating,
    },
    cardText: {
        color: colors.text,
        fontSize: 13,
        fontWeight: '500',
    },
    caption: {
        color: colors.textSecondary,
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '500',
        textAlign: 'center',
        paddingTop: 12,
    },
});
