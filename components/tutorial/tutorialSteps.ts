// Captured on the emulator at 1080×2424. Callout x and y are fractions of the screenshot.
export type Callout = {
    n: number;
    text: string;
    x: number;
    y: number;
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
            { n: 1, text: 'Open the Add menu', x: 0.225, y: 0.885 },
            { n: 2, text: 'Choose a component', x: 0.9, y: 0.736 },
        ],
    },
    {
        title: 'Select and edit',
        caption: 'Tap a component to select it. Its essential properties open below the canvas.',
        image: require('../../assets/tutorial/02-select.jpg'),
        callouts: [
            { n: 1, text: 'Selected component', x: 0.053, y: 0.276 },
            { n: 2, text: 'Change text, size and colour', x: 0.41, y: 0.677 },
        ],
    },
    {
        title: 'All properties',
        caption: 'Switch to All properties for every setting. Search by name or jump between sections.',
        image: require('../../assets/tutorial/03-all.jpg'),
        callouts: [
            { n: 1, text: 'Switch mode', x: 0.915, y: 0.395 },
            { n: 2, text: 'Search by name', x: 0.9, y: 0.454 },
            { n: 3, text: 'Jump to a section', x: 0.78, y: 0.51 },
        ],
    },
    {
        title: 'Drag to rearrange',
        caption: 'Press and hold a component, then drag it to a new spot inside the container. Here both Buttons sit inside the grey container.',
        image: require('../../assets/tutorial/04-drag.jpg'),
        callouts: [
            { n: 1, text: 'Drag a component', x: 0.08, y: 0.341 },
            { n: 2, text: 'Drop it inside the container', x: 0.5, y: 0.454 },
        ],
    },
    {
        title: 'Canvas settings',
        caption: 'Open Canvas Settings to set the direction, wrapping and alignment for the whole screen.',
        image: require('../../assets/tutorial/05-canvas.jpg'),
        callouts: [
            { n: 1, text: 'Row or column', x: 0.49, y: 0.691 },
            { n: 2, text: 'Wrap items', x: 0.51, y: 0.764 },
            { n: 3, text: 'Alignment', x: 0.8, y: 0.836 },
        ],
    },
    {
        title: 'AI layout ideas',
        caption: 'Tap AI for layout ideas. Compare each option with the original, then apply it or back up first. Undo lasts six seconds.',
        image: require('../../assets/tutorial/06-ai.jpg'),
        callouts: [
            { n: 1, text: 'Pick a layout option', x: 0.53, y: 0.152 },
            { n: 2, text: 'Original, to compare', x: 0.05, y: 0.152 },
            { n: 3, text: 'Apply the chosen option', x: 0.72, y: 0.941 },
        ],
    },
    {
        title: 'Save and leave',
        caption: 'Name your screen in the More panel, then tap Back to return to your projects.',
        image: require('../../assets/tutorial/07-save.jpg'),
        callouts: [
            { n: 1, text: 'Open the More panel', x: 0.94, y: 0.905 },
            { n: 2, text: 'Name your screen', x: 0.9, y: 0.66 },
            { n: 3, text: 'Back to your projects', x: 0.1, y: 0.75 },
        ],
    },
];

export const tutorialImages: number[] = tutorialSteps.map((step) => step.image);
