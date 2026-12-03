import { useState } from 'react';
import { Image, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { colors } from '@/constants/theme';
import type { TutorialStep } from './tutorialSteps';

// shortcut: every capture comes from one 1080×2424 emulator, so the aspect is fixed; read the asset size if a new device is shot.
const IMAGE_ASPECT = 2424 / 1080;
const BADGE = 24;
const PIN = 18; // smaller on the picture so it does not hide the label it points at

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

// Numbers sit on the screenshot; their text is listed underneath, so nothing overlaps the picture.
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
                        {step.callouts.map((c) => (
                            <View
                                key={c.n}
                                pointerEvents="none"
                                style={[styles.badge, { left: c.x * rect.width - PIN / 2, top: c.y * rect.height - PIN / 2 }]}
                            >
                                <Text style={styles.pinText}>{c.n}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>
            <View style={styles.legend}>
                {step.callouts.map((c) => (
                    <View key={c.n} style={styles.legendRow}>
                        <View style={styles.legendBadge}>
                            <Text style={styles.badgeText}>{c.n}</Text>
                        </View>
                        <Text style={styles.legendText}>{c.text}</Text>
                    </View>
                ))}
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
        width: PIN,
        height: PIN,
        borderRadius: PIN / 2,
        backgroundColor: colors.text,
        borderWidth: 1.5,
        borderColor: colors.bg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeText: {
        color: colors.bg,
        fontSize: 12,
        fontWeight: '700',
    },
    pinText: {
        color: colors.bg,
        fontSize: 10,
        fontWeight: '700',
    },
    legend: {
        width: '100%',
        gap: 8,
        paddingTop: 12,
    },
    legendRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    legendBadge: {
        width: BADGE,
        height: BADGE,
        borderRadius: BADGE / 2,
        backgroundColor: colors.text,
        alignItems: 'center',
        justifyContent: 'center',
    },
    legendText: {
        flex: 1,
        color: colors.text,
        fontSize: 14,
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
