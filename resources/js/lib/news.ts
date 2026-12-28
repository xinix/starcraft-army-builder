/** A release with new features, as announced on the homepage. */
export type NewsItem = {
    version: string;
    /** DD/MM/YYYY, the same as in CHANGELOG.md. */
    date: string;
    title: string;
    text: string;
    /** Highlights, shown only while this is the newest item. */
    points?: { title: string; text: string }[];
};

/**
 * New features for the homepage, newest first. Add an item for every release
 * with a "New" section in CHANGELOG.md; news.test.ts fails when one is missing.
 * Leave out fixes. The homepage shows the first four.
 */
export const NEWS: NewsItem[] = [
    {
        version: '0.12.0',
        date: '28/12/2026',
        title: 'Continue your game',
        text: 'Left play mode halfway through a game? The homepage now has a Continue game button that takes you straight back, and shows your army, round and score.',
    },
    {
        version: '0.11.0',
        date: '28/12/2026',
        title: 'Learn to play together',
        text: 'The tutorial now works for two: one plays Terran, the other Zerg, and each step tells both players what to do.',
        points: [
            {
                title: 'One screen or two',
                text: 'Read along on one screen, or open it on two phones and pick your side.',
            },
            {
                title: 'Know what to bring',
                text: 'The tutorial starts with a list of the units, cards and terrain you need.',
            },
        ],
    },
    {
        version: '0.10.0',
        date: '28/12/2026',
        title: 'Learn to play',
        text: 'Never played before? Choose Learn to play on the homepage or in the menu, and follow a guided first round of Terran against Zerg.',
        points: [
            {
                title: 'See every move',
                text: 'A battle map shows the units, distances and lines of sight at each step.',
            },
            {
                title: 'Roll the dice',
                text: 'Go through example attacks roll by roll, from the first hit to the damage.',
            },
            {
                title: 'Rules in plain words',
                text: 'Each step explains one rule and tells you where to find it in the rulebook.',
            },
            {
                title: 'Play along',
                text: 'Set up your own miniatures and do the same at your table.',
            },
        ],
    },
    {
        version: '0.9.0',
        date: '26/12/2026',
        title: 'Share armies by QR code',
        text: 'Introducing a new player? Build both armies, show the QR code of one, and your opponent adds it to their own phone.',
        points: [
            {
                title: 'Add to my armies',
                text: 'Open a shared army and keep your own copy with one tap.',
            },
            {
                title: 'No account needed',
                text: 'Without an account the army is kept on your device, ready to play or change.',
            },
            {
                title: 'Scan army code',
                text: "Scan from the menu, the homepage or play mode, or with your phone's own camera app.",
            },
        ],
    },
    {
        version: '0.8.0',
        date: '26/12/2026',
        title: 'Play mode',
        text: 'Take your army to the table. Open an army and choose Play this army in the menu to follow the whole game on your phone, tablet or laptop.',
        points: [
            {
                title: 'Unit stats at a glance',
                text: 'See the weapons and abilities each unit can use in this phase, and track damage, lost models and activations.',
            },
            {
                title: 'Abilities per phase',
                text: 'Everything your faction, buildings and units can do right now, in one list.',
            },
            {
                title: 'Scenario and score',
                text: 'Play any scenario and deployment, and keep count of rounds, mission markers and victory points.',
            },
            {
                title: 'Works without internet',
                text: 'Open play mode once while online and your army and game stay on your device.',
            },
        ],
    },
    {
        version: '0.7.0',
        date: '15/12/2026',
        title: 'Duplicate an army',
        text: 'Copy a saved army with all its cards, units and upgrades, and try a variation without touching the original.',
    },
    {
        version: '0.6.0',
        date: '14/12/2026',
        title: 'Scenario cards and maps',
        text: 'See the printed mission and deployment cards, with a tactical map of every battlefield. You can also duplicate a unit with its upgrades.',
    },
    {
        version: '0.5.0',
        date: '14/12/2026',
        title: 'Card art and card viewer',
        text: "Archon's card art in the builder, both sides of every printed card in the card viewer, and the full text of every ability.",
    },
];
