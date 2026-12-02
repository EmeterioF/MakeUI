// Opal-derived palette, inverted for MakeUI: white is primary, black is secondary.
// Source: Opal brand kit (black/white/#BCBBC0/#3A3A3A), reversed.
// Derived values (surface, border, danger, selected) are tints of black or white;
// the brand kit defines none of them.
// Primary buttons are text-coloured (black) with bg-coloured labels (white).
export const colors = {
    bg: '#FFFFFF',
    text: '#000000',
    textSecondary: '#4A4A4F',
    surface: '#F2F2F4',
    border: 'rgba(0,0,0,0.08)',
    scrim: 'rgba(0,0,0,0.4)',
    danger: '#D92D20',
    dangerFill: 'rgba(217,45,32,0.10)',
    selected: 'rgba(0,0,0,0.06)',
} as const;

// Floating chrome (toolbar, panels, menus) sits over the canvas: a soft drop shadow, not a halo.
export const floating = {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
} as const;

// Font family is intentionally not set: the system font is SF Pro on iOS.
