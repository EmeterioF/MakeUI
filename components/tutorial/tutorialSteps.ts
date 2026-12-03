// Captured on the emulator at 1080×2400. Callout x and y are fractions of the screenshot.
export type Callout = {
    n: number;
    text: string;
    x: number;
    y: number;
    side: 'left' | 'right';
};

export type TutorialStep = {
    title: string;
    caption: string;
    image: number;
    callouts: Callout[];
};

export const tutorialSteps: TutorialStep[] = [
    {
        title: 'Add components',
        caption: 'Tap Add to open the list of components, then pick one to place on the canvas.',
        image: require('../../assets/tutorial/01-add.jpg'),
        callouts: [
            { n: 1, text: 'Open the Add menu', x: 0.142, y: 0.915, side: 'right' },
            { n: 2, text: 'Choose a component', x: 0.37, y: 0.6375, side: 'right' },
        ],
    },
    {
        title: 'Select and edit',
        caption: 'Tap a component to select it. Its essential properties open below the canvas.',
        image: require('../../assets/tutorial/02-select.jpg'),
        callouts: [
            { n: 1, text: 'Selected component', x: 0.167, y: 0.1125, side: 'right' },
            { n: 2, text: 'Change text, size and colour', x: 0.741, y: 0.615, side: 'left' },
        ],
    },
    {
        title: 'All properties',
        caption: 'Switch to All properties for every setting. Search by name or jump between sections.',
        image: require('../../assets/tutorial/03-all.jpg'),
        callouts: [
            { n: 1, text: 'Switch mode', x: 0.52, y: 0.399, side: 'right' },
            { n: 2, text: 'Search by name', x: 0.463, y: 0.458, side: 'right' },
            { n: 3, text: 'Jump to a section', x: 0.231, y: 0.563, side: 'right' },
        ],
    },
    {
        title: 'Drag to rearrange',
        caption: 'Press and hold a component, then drag it into a View to nest it. Here the Button sits inside the View.',
        image: require('../../assets/tutorial/04-drag.jpg'),
        callouts: [
            { n: 1, text: 'Inside the View', x: 0.211, y: 0.3475, side: 'right' },
            { n: 2, text: 'Drop it on the View', x: 0.86, y: 0.4, side: 'left' },
        ],
    },
    {
        title: 'Canvas settings',
        caption: 'Open Canvas Settings to set the direction, wrapping and alignment for the whole screen.',
        image: require('../../assets/tutorial/05-canvas.jpg'),
        callouts: [
            { n: 1, text: 'Row or column', x: 0.33, y: 0.698, side: 'right' },
            { n: 2, text: 'Wrap items', x: 0.37, y: 0.772, side: 'right' },
            { n: 3, text: 'Alignment', x: 0.642, y: 0.845, side: 'left' },
        ],
    },
    {
        title: 'AI layout ideas',
        caption: 'Tap AI for layout ideas. Compare them with your original, then apply or back up first. Undo lasts six seconds.',
        image: require('../../assets/tutorial/06-ai.jpg'),
        callouts: [
            { n: 1, text: 'Ask AI for layout ideas', x: 0.75, y: 0.915, side: 'left' },
        ],
    },
    {
        title: 'Save and leave',
        caption: 'Name your screen in the More panel, then tap Save and go home. The X saves and closes too.',
        image: require('../../assets/tutorial/07-save.jpg'),
        callouts: [
            { n: 1, text: 'Open the More panel', x: 0.906, y: 0.927, side: 'left' },
            { n: 2, text: 'Name your screen', x: 0.5, y: 0.667, side: 'right' },
            { n: 3, text: 'Save and close', x: 0.083, y: 0.155, side: 'right' },
        ],
    },
];

export const tutorialImages: number[] = tutorialSteps.map((step) => step.image);
