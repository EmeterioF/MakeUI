import { Easing, FadeOut, Keyframe, LinearTransition } from 'react-native-reanimated';

// Strong ease-out: the default for anything entering or settling. Never ease-in on UI.
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

// The iOS sheet curve, for things that rise from an edge.
export const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1);

// Floating chrome grows out of the toolbar: a few px of travel, never scale(0).
export const menuEnter = new Keyframe({
    from: { opacity: 0, transform: [{ translateY: 8 }, { scale: 0.96 }] },
    to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: EASE_OUT },
}).duration(180);

export const panelEnter = new Keyframe({
    from: { opacity: 0, transform: [{ translateY: 12 }] },
    to: { opacity: 1, transform: [{ translateY: 0 }], easing: EASE_OUT },
}).duration(220);

// Exits are quicker than entrances: the user has already decided.
export const quickExit = FadeOut.duration(130);

// Anything that changes size or position glides to its new layout.
export const panelLayout = LinearTransition.duration(220);

// Screen-level shared axis: going in moves right-to-left, coming back reverses it.
export const axisInFromRight = new Keyframe({
    from: { opacity: 0, transform: [{ translateX: 24 }] },
    to: { opacity: 1, transform: [{ translateX: 0 }], easing: EASE_OUT },
}).duration(240);

export const axisInFromLeft = new Keyframe({
    from: { opacity: 0, transform: [{ translateX: -24 }] },
    to: { opacity: 1, transform: [{ translateX: 0 }], easing: EASE_OUT },
}).duration(240);

export const axisOutToRight = new Keyframe({
    from: { opacity: 1, transform: [{ translateX: 0 }] },
    to: { opacity: 0, transform: [{ translateX: 24 }], easing: EASE_OUT },
}).duration(180);

export const axisOutToLeft = new Keyframe({
    from: { opacity: 1, transform: [{ translateX: 0 }] },
    to: { opacity: 0, transform: [{ translateX: -24 }], easing: EASE_OUT },
}).duration(180);
