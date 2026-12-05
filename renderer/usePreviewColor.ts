import { useAnimatedStyle } from 'react-native-reanimated';
import type { ColorPreview } from '@/editor/colorPreviewStore';
import type { ComponentStyle } from '@/editor/componentNodeTypes';

export function usePreviewColor(preview: ColorPreview | null, style: ComponentStyle, target: 'box' | 'text' | 'field' = 'box') {
    const source = preview?.color;
    const field = preview?.field;
    const { color, backgroundColor, borderColor } = style;
    return useAnimatedStyle(() => {
        const draft = source?.get();
        return {
            ...(target !== 'box' && { color: field === 'color' ? draft ?? color : color }),
            ...(target !== 'text' && {
                backgroundColor: field === 'backgroundColor' ? draft ?? backgroundColor : backgroundColor,
                borderColor: field === 'borderColor' ? draft ?? borderColor : borderColor,
            }),
        };
    });
}
