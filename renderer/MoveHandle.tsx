import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GestureDetector, type GestureType } from 'react-native-gesture-handler';
import { colors } from '@/constants/theme';

const TOUCH_SIZE = 44;
// How far the grip's touch area sits outside the node's top-left corner.
export const MOVE_HANDLE_INSET = TOUCH_SIZE / 2;

// Grip on the selected node. Drag it to move or reorder the node right away, without holding first.
export function MoveHandle({ gesture }: { gesture: GestureType }) {
    return (
        <GestureDetector gesture={gesture}>
            <View collapsable={false} style={styles.touchArea}>
                <View style={styles.grip}>
                    <Ionicons name="reorder-three-outline" size={16} color={colors.bg} />
                </View>
            </View>
        </GestureDetector>
    );
}

const styles = StyleSheet.create({
    touchArea: {
        position: 'absolute', zIndex: 10,
        left: -MOVE_HANDLE_INSET, top: -MOVE_HANDLE_INSET,
        width: TOUCH_SIZE, height: TOUCH_SIZE,
        alignItems: 'center', justifyContent: 'center',
    },
    grip: {
        width: 24, height: 24, borderRadius: 12,
        backgroundColor: colors.text,
        alignItems: 'center', justifyContent: 'center',
    },
});
