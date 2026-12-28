import type { AttackKey } from '@/lib/learn/dice';
import type { Side } from '@/lib/learn/duo';
import type { Overlay, TableKey, UnitKey, View } from '@/lib/learn/scene';
import { MARKERS, SPOTS } from '@/lib/learn/scene';

/**
 * The tutorial: the first round of an example game, one idea per step. The texts explain the
 * official rules in our own words and name the part of the rulebook they come from. Numbers in
 * the example (stats, dice, distances) are checked by learn.test.ts.
 */
export const CHAPTERS = [
    { key: 'briefing', name: 'Briefing', short: 'Brief' },
    { key: 'movement', name: 'Movement', short: 'Move' },
    { key: 'assault', name: 'Assault', short: 'Assault' },
    { key: 'combat', name: 'Combat', short: 'Combat' },
    { key: 'scoring', name: 'Scoring', short: 'Score' },
] as const;

export type ChapterKey = (typeof CHAPTERS)[number]['key'];

export type Quiz = {
    /** Who answers when two people play; both when left out. */
    for?: Side;
    question: string;
    options: { text: string; correct?: boolean; why: string }[];
};

/** What the table looks like at a moment. */
export type Moment = {
    table: TableKey;
    damage?: Partial<Record<UnitKey, number>>;
};

export type Rule = { title: string; points: string[]; ref: string };

export type Step = {
    id: string;
    chapter: ChapterKey;
    title: string;
    text: string[];
    /** The rule behind the example. */
    rule?: Rule;
    /** A second rule that belongs here. */
    extra?: Rule;
    /** Show the list of units, cards and terrain. */
    gear?: true;
    /** The table shows another game, not the battle of the story. */
    example?: true;
    /** What to do when you play along with your own miniatures. */
    atTable?: string;
    moment?: Moment;
    /** The table once the dice of this step are rolled. */
    after?: Moment;
    view?: View;
    overlays?: Overlay[];
    /** Units the step is about. */
    focus?: UnitKey[];
    /** Supply in play for you and the opponent. */
    supply?: [you: number, opponent: number];
    attack?: AttackKey;
    quiz?: Quiz;
    /** A printed unit card with its numbers explained. */
    card?: {
        slug: string;
        name: string;
        facts: { label: string; value: string; text: string }[];
    };
    list?: { title: string; text: string }[];
};

/** Supply pool of the example mission (Frontlines, Skirmish) in the first round. */
export const SUPPLY_POOL = 3;

const LEFT_FLANK: View = { x: 17.5, y: 7.5, size: 17 };
const CENTRE: View = { x: 20.5, y: 11.5, size: 21 };
const MELEE: View = { x: 22.6, y: 9.4, size: 10 };

export const STEPS: Step[] = [
    {
        id: 'welcome',
        chapter: 'briefing',
        title: 'Your first battle',
        text: [
            'You lead a small Terran force against the Zerg. Together we play the first round of a game, one move at a time.',
            'Each step shows what happens on the table and the rule behind it. You can just read along, or put these miniatures on your own table and do the same.',
        ],
        gear: true,
        atTable:
            'Don’t put any units on the table yet. They arrive one by one during the round.',
    },
    {
        id: 'round',
        chapter: 'briefing',
        title: 'How a game works',
        text: [
            'This example is a Skirmish game, the smaller size. Three things to know before you start:',
        ],
        list: [
            {
                title: 'How you win',
                text: 'Score the most victory points. You earn them by holding mission markers and destroying enemy units.',
            },
            {
                title: 'How a game runs',
                text: 'Usually 5 rounds. Every round has the same 4 phases: Movement, Assault, Combat and Scoring.',
            },
            {
                title: 'How turns work',
                text: 'You and your opponent take turns with one unit each. Nobody waits for a whole army to move.',
            },
        ],
        rule: {
            title: 'Dice',
            points: [
                'D6 is a normal die. For a D3, roll a D6, halve it and round up.',
                '“3+” means a 3 or higher succeeds. A 6 always succeeds and a 1 always fails.',
                'You may measure anything, at any time.',
            ],
            ref: '3.1, 3.6, 4.1',
        },
    },
    {
        id: 'card',
        chapter: 'briefing',
        title: 'Read a unit card',
        text: [
            'Every unit has a card. The top row says how it moves and survives. The boxes below say what it can do in each phase.',
        ],
        card: {
            slug: 'marine',
            name: 'Marine',
            facts: [
                {
                    label: 'Speed',
                    value: '4/7',
                    text: 'Moves up to 4 inches. The second number is for a unit with only one model.',
                },
                {
                    label: 'Armour',
                    value: '5+',
                    text: 'Roll this or higher to stop a hit.',
                },
                {
                    label: 'Evade',
                    value: '5+',
                    text: 'A second chance to stop damage, only when a rule allows it.',
                },
                {
                    label: 'Hit points',
                    value: '2',
                    text: 'Damage one model takes before you remove it.',
                },
                {
                    label: 'Size',
                    value: '2',
                    text: 'Height, for seeing over terrain.',
                },
                {
                    label: 'Models / supply',
                    value: '6 = 1',
                    text: 'Supply is the weight of the unit. It drops as you lose models.',
                },
            ],
        },
        rule: {
            title: 'Weapons',
            points: [
                'RNG is the range in inches. E means close combat.',
                'RoA is how many dice each model rolls. Hit is what those dice need.',
                'Dmg is the damage of each die that gets through.',
                'Surge type and S Dice help you against one kind of target. You see that in the Assault Phase.',
            ],
            ref: '5.1',
        },
    },
    {
        id: 'battlefield',
        chapter: 'briefing',
        title: 'The battlefield',
        text: [
            'You see the table from above. You enter from the bottom edge, the Zerg from the top. The three numbered circles are the mission markers you fight over.',
            'The mission is Frontlines: from round 2, each marker you control gives 1 point every round. Destroyed enemy supply gives points from round 1.',
        ],
        moment: { table: 'empty' },
        rule: {
            title: 'Terrain in this example',
            points: [
                'Grey ruins are Size 2. You can’t walk through them and Marines can’t see over them.',
                'Green patches are Grass. You can’t see through it, but you can walk through. Then it is flattened and you remove it.',
                'Shaded strips are the Zones of Influence. Units that arrive can’t end inside the enemy’s strip.',
            ],
            ref: '7.1, 8.5.3, 9.3',
        },
        atTable:
            'Set up only the terrain and the three markers, as on the map. The markers are on the middle line: one in the centre, the others 6" from the sides.',
    },
    {
        id: 'supply',
        chapter: 'briefing',
        title: 'Supply and Reserves',
        text: [
            'The table starts empty. All units wait in Reserves and arrive during the game, like in StarCraft.',
            'The mission card says how much supply you may have on the table: 3 in round 1, and 1 more each round after that.',
        ],
        moment: { table: 'empty' },
        supply: [0, 0],
        rule: {
            title: 'Supply',
            points: [
                'Available supply = supply pool minus the supply of your units on the table.',
                'A unit may only arrive when its supply fits.',
                'When you lose models your supply drops, which makes room for a new unit.',
                'In the last round there is no limit.',
            ],
            ref: '6.2, 8.3',
        },
        quiz: {
            for: 'terran',
            question:
                'Your Marines, Marauders and Medics are 1 supply each. How many of them can arrive in round 1?',
            options: [
                {
                    text: 'Only one',
                    why: 'Not quite. You bring one unit per turn, but you get several turns in a phase.',
                },
                {
                    text: 'All three',
                    correct: true,
                    why: 'Right. 1 + 1 + 1 fits exactly in the pool of 3.',
                },
            ],
        },
    },
    {
        id: 'roll-off',
        chapter: 'briefing',
        title: 'Who goes first?',
        text: [
            'Both players roll 2 dice and add them up. You roll 9, the Zerg player rolls 6. You win.',
            'The winner gives the First Player Marker to either player. You keep it, and decide to start.',
        ],
        moment: { table: 'empty' },
        supply: [0, 0],
        rule: {
            title: 'First Player Marker',
            points: [
                'At the start of each phase, its holder chooses who takes the first turn.',
                'It changes hands during the game, so watch for it.',
                'Going second can be better: you see what your opponent does first.',
            ],
            ref: '8.2',
        },
        atTable: 'Roll 2D6 each. Roll again on a tie.',
    },
    {
        id: 'movement',
        chapter: 'movement',
        title: 'Phase 1: Movement',
        text: [
            'You take turns. On your turn you pick one unit and it does one action. Then your opponent does the same.',
        ],
        moment: { table: 'empty' },
        supply: [0, 0],
        list: [
            { title: 'Deploy', text: 'Bring a unit in from Reserves.' },
            { title: 'Move', text: 'Move a unit up to its Speed.' },
            {
                title: 'Disengage',
                text: 'Walk away from close combat. That unit usually can’t shoot or charge this round.',
            },
            { title: 'Hold', text: 'Stay where you are.' },
        ],
        rule: {
            title: 'Activations',
            points: [
                'Each unit acts once per phase. Put an Activation Marker next to it when it is done.',
                'Nothing is on the table yet, so in round 1 this phase is mostly about deploying.',
            ],
            ref: '8.2, 8.4',
        },
    },
    {
        id: 'deploy',
        chapter: 'movement',
        title: 'You deploy the Marines',
        text: [
            'Pick one Marine as the Leading Model, the one with the bright ring. It starts at your table edge and moves up to 4 inches, its Speed.',
            'Then place the other five around it. You don’t measure their path. They only have to end close enough to the leader.',
        ],
        moment: { table: 'marinesIn' },
        view: LEFT_FLANK,
        focus: ['marines'],
        overlays: [
            { kind: 'leader', unit: 'marines', model: 0 },
            {
                kind: 'line',
                from: [18.9, 0],
                to: [18.9, 4],
                label: '4" move',
                labelSide: 'right',
                tone: 'info',
            },
            {
                kind: 'circle',
                at: SPOTS.marinesDeployed[0],
                r: 3.63,
                label: '3" coherency',
                tone: 'good',
            },
        ],
        supply: [1, 0],
        rule: {
            title: 'Moving a unit',
            points: [
                'Measure only the Leading Model, along the path it really takes.',
                'All other models end completely within 3" of the leader. This is called coherency.',
                'They also need a clear link to the leader, directly or through each other, that no wall or other unit blocks.',
                'No model may end within 1" of an enemy, unless it charges.',
            ],
            ref: '4.3, 4.4, 8.5.3, 8.5.5',
        },
        atTable:
            'Put the front Marines as far forward as you can: 4" for the leader plus 3" of coherency.',
    },
    {
        id: 'ambush',
        chapter: 'movement',
        title: 'The Roaches ambush',
        text: [
            'The Zerg player answers with Roaches. Their Burrow Ambush upgrade puts them up to 18 inches from their own edge, straight into the middle.',
            'That is much further than their Speed of 4. Cards often break the normal rules, and then the card is right.',
        ],
        moment: { table: 'ambush' },
        view: { x: 19.5, y: 13, size: 26 },
        focus: ['roaches'],
        overlays: [
            { kind: 'leader', unit: 'roaches', model: 0 },
            {
                kind: 'line',
                from: SPOTS.marinesDeployed[2],
                to: SPOTS.roachesAmbush[1],
                label: 'More than 10"',
                labelSide: 'right',
                tone: 'info',
            },
        ],
        supply: [1, 1],
        rule: {
            title: 'Are the Roaches burrowed now?',
            points: [
                'No. Burrow Ambush only says how they arrive: anywhere up to 18" in, but not within 10" of an enemy. Then they stand on the table like any other unit.',
                'So the Marines can shoot at them as normal, and the Roaches don’t get the Evade Roll of a burrowed unit.',
                'To go under the ground they need another ability on their card, Burrow. It costs 2 BM and doesn’t work while they are engaged.',
            ],
            ref: '2.6.2, Roach card',
        },
        extra: {
            title: 'What Burrowed does',
            points: [
                'The unit is hard to shoot: an enemy model must be within 4" to pick it as a target. This is called Hidden.',
                'It gets an Evade Roll against every attack.',
                'It can’t shoot or charge, and it can’t hold a mission marker.',
                'It comes back up as soon as it moves or runs, unless an upgrade says otherwise.',
            ],
            ref: 'Part 11, Burrowed and Hidden',
        },
        quiz: {
            for: 'terran',
            question:
                'Suppose the Roaches did burrow, 11" away from your Marines. Could your Marines shoot at them?',
            options: [
                {
                    text: 'Yes, 11" is in range',
                    why: 'The rifle reaches 12", but a burrowed unit is Hidden. You can only shoot at it from within 4".',
                },
                {
                    text: 'No, they are too far away',
                    correct: true,
                    why: 'Right. You have to be within 4" of a burrowed unit. And even then it gets an Evade Roll.',
                },
            ],
        },
    },
    {
        id: 'marauders',
        chapter: 'movement',
        title: 'Go! Go! Go!',
        text: [
            'Marauders are good against armoured targets like Roaches. You deploy them, 4 inches in.',
            'Then you use your Barracks card. Its ability Go! Go! Go! gives them an extra 2 inch move. It costs 1 CP, so you turn the Barracks card face down.',
        ],
        moment: { table: 'maraudersIn' },
        view: CENTRE,
        focus: ['marauders'],
        overlays: [{ kind: 'leader', unit: 'marauders', model: 1 }],
        supply: [2, 1],
        rule: {
            title: 'Paying for abilities',
            points: [
                'Terran abilities cost CP, Zerg BM and Protoss PE.',
                'You pay by turning a faction or tactical card face down. It gives you the resource printed on it.',
                'A face-down card does nothing more this round. All cards turn back up at the end of the round.',
                'So each card is one choice per round: its own ability, or paying for something else.',
            ],
            ref: '10.5',
        },
        atTable: 'Turn the Barracks card face down now.',
    },
    {
        id: 'all-in',
        chapter: 'movement',
        title: 'Everyone arrives',
        text: [
            'You keep taking turns. The Zerg player brings 12 Zerglings behind a ruin. You bring the Medics in behind your Marines. The Queen comes last.',
            'Both of you now have 3 supply on the table, which is the limit for this round.',
        ],
        moment: { table: 'allIn' },
        focus: ['zerglings', 'medics', 'queen'],
        overlays: [
            {
                kind: 'line',
                from: SPOTS.marinesDeployed[4],
                to: SPOTS.zerglingsDeployed[0],
                label: 'Can’t see',
                labelSide: 'left',
                tone: 'bad',
            },
        ],
        supply: [3, 3],
        rule: {
            title: 'Line of sight',
            points: [
                'Look from above and draw a line from base to base. Nothing in the way? Then you can see it.',
                'Terrain blocks the line when it is at least as big as both models. A Size 2 ruin hides Zerglings (1) from Marines (2).',
                'A model within 1" of the terrain is also hidden behind it when the terrain is at least as big as that model.',
            ],
            ref: '7.1',
        },
        quiz: {
            for: 'terran',
            question:
                'It is your turn, but all your units have acted. What do you do?',
            options: [
                {
                    text: 'Pass',
                    correct: true,
                    why: 'Right. You are the first to pass, so you take the First Player Marker for the next phase.',
                },
                {
                    text: 'Move the Marines again',
                    why: 'Not possible. A unit acts only once per phase, so you have to pass.',
                },
            ],
        },
    },
    {
        id: 'passing',
        chapter: 'movement',
        title: 'Why passing early is good',
        text: [
            'You pass first and take the First Player Marker. The Zerg player has nothing left either and passes too. The Movement Phase is over.',
            'You may also pass while you still have units left. It gives you the marker, but those units do nothing more in this phase.',
        ],
        moment: { table: 'allIn' },
        supply: [3, 3],
        rule: {
            title: 'Passing',
            points: [
                'The first player to pass takes the First Player Marker for the next phase.',
                'After you pass you are done for this phase. Your opponent finishes their turns.',
                'This works the same in the Assault Phase.',
            ],
            ref: '8.2.1',
        },
        atTable:
            'Every unit on the table should have an Activation Marker next to it now.',
    },
    {
        id: 'assault',
        chapter: 'assault',
        title: 'Phase 2: Assault',
        text: [
            'Again you take turns, one unit and one action at a time. You hold the marker and choose to go first: the Roaches are close, so you want to shoot before they charge.',
        ],
        moment: { table: 'allIn' },
        view: CENTRE,
        supply: [3, 3],
        list: [
            { title: 'Ranged Attack', text: 'Shoot an enemy you can see.' },
            {
                title: 'Charge',
                text: 'Run at an enemy and start close combat.',
            },
            {
                title: 'Run',
                text: 'Move again, up to your Speed, instead of attacking.',
            },
            { title: 'Hold', text: 'Do nothing.' },
        ],
        rule: {
            title: 'Assault Phase',
            points: [
                'Every unit on the table may act, also units that arrived this round.',
                'It is one action: a unit can’t run and shoot in the same phase.',
            ],
            ref: '8.6, 8.7',
        },
    },
    {
        id: 'target',
        chapter: 'assault',
        title: 'Pick a target',
        text: [
            'Your Marines aim at the Roaches. Their C-14 Rifle reaches 12 inches. Measure from the edge of each Marine’s base to the nearest Roach.',
        ],
        moment: { table: 'allIn' },
        view: { x: 19.5, y: 11, size: 20 },
        focus: ['marines', 'roaches'],
        overlays: [
            {
                kind: 'line',
                from: SPOTS.marinesDeployed[1],
                to: SPOTS.roachesAmbush[1],
                tone: 'good',
            },
            {
                kind: 'line',
                from: SPOTS.marinesDeployed[2],
                to: SPOTS.roachesAmbush[1],
                tone: 'good',
            },
            {
                kind: 'line',
                from: SPOTS.marinesDeployed[3],
                to: SPOTS.roachesAmbush[1],
                label: '12" or less',
                labelSide: 'right',
                tone: 'good',
            },
            {
                kind: 'line',
                from: SPOTS.marinesDeployed[4],
                to: SPOTS.roachesAmbush[1],
                label: 'Too far',
                labelSide: 'left',
                tone: 'bad',
            },
        ],
        supply: [3, 3],
        rule: {
            title: 'A legal target',
            points: [
                'In range and visible. Check this for each model that shoots.',
                'The weapon can hit it: Ground, Flying or All.',
                'The target is not in close combat, unless your own unit is in that fight.',
                'All models with the same weapon shoot at the same target.',
            ],
            ref: '8.7.3',
        },
        quiz: {
            for: 'terran',
            question:
                'Three Marines are within 12" of a Roach, three are not. Each Marine rolls 2 dice. How many dice do you roll?',
            options: [
                {
                    text: '6 dice',
                    correct: true,
                    why: 'Right. Only the three Marines in range shoot: 3 × 2 = 6.',
                },
                {
                    text: '12 dice',
                    why: 'That would be all six Marines, but the three at the back are too far away.',
                },
            ],
        },
    },
    {
        id: 'shoot',
        chapter: 'assault',
        title: 'The Marines shoot',
        text: [
            'Every attack works like this: you roll to hit, the defender rolls to save, and the dice that are left do damage.',
        ],
        moment: { table: 'allIn' },
        after: { table: 'allIn', damage: { roaches: 1 } },
        view: { x: 19.5, y: 11, size: 20 },
        focus: ['marines', 'roaches'],
        attack: 'marinesShoot',
        supply: [3, 3],
        rule: {
            title: 'Ranged attack',
            points: [
                'Dice that hit go to the defender, who rolls them against Armour.',
                'Dice that fail the Armour Roll do damage.',
                'A Roach has 4 hit points, so 1 damage doesn’t remove it. Put a damage marker next to the unit. Damage stays until it is healed.',
            ],
            ref: '8.7.4',
        },
        extra: {
            title: 'Why no Evade Roll?',
            points: [
                'Evade is a second save, after Armour. Roll one die for each die that is about to do damage, also those that skipped Armour with Surge. Every success cancels one.',
                'You only get it when a rule gives it: your unit is engaged and gets shot at, it is Burrowed or Hidden, it is shot at from below while on high ground, or an ability says so.',
                'None of that is true for these Roaches, so this time they roll Armour only.',
            ],
            ref: '8.7.4, 7.1.3, Part 11',
        },
        atTable: 'Roll your own dice if you like. Your battle may go better!',
    },
    {
        id: 'charge',
        chapter: 'assault',
        title: 'The Roaches charge',
        text: [
            'Now the Zerg player charges your Marauders. A charge is Speed plus one die: 4 + D6. They need 7 inches to reach you, so a 3 or higher.',
            'You react with Concussive Shells, printed on the Marauder card. It takes 2 off their Speed and costs 1 CP, so you turn Terran Armed Forces face down. Now they need a 5.',
            'They roll a 6. That is 2 + 6 = 8 inches, and they reach you.',
        ],
        moment: { table: 'charged', damage: { roaches: 1 } },
        view: CENTRE,
        focus: ['roaches', 'marauders'],
        overlays: [
            {
                kind: 'line',
                from: SPOTS.roachesAmbush[0],
                to: SPOTS.roachesCharged[0],
                label: 'Up to 8"',
                labelSide: 'right',
                tone: 'info',
            },
        ],
        supply: [3, 3],
        rule: {
            title: 'Charging',
            points: [
                'Name your target first, then roll. You don’t need to see it.',
                'The leader must end within 1" of the target. Put models in base contact where you can.',
                'If the roll is too low, the unit stays where it is and its turn is over.',
                'Models within 1" of each other are engaged: locked in close combat.',
                'Each player may use one reaction per activation.',
            ],
            ref: '7.2, 8.7.7, 2.7.3',
        },
    },
    {
        id: 'impact',
        chapter: 'assault',
        title: 'The charge hits home',
        text: [
            'Roaches have Devastating Charge: IMPACT (2) 4+. Right after a successful charge, each Roach in the fight rolls 2 extra dice that hit on 4+.',
        ],
        moment: { table: 'charged', damage: { roaches: 1 } },
        after: { table: 'charged', damage: { roaches: 1, marauders: 1 } },
        view: MELEE,
        focus: ['roaches', 'marauders'],
        attack: 'roachImpact',
        supply: [3, 3],
        rule: {
            title: 'Who rolls for IMPACT?',
            points: [
                'IMPACT (2) 4+ means 2 dice for each model in the fight. Each die hits on 4+.',
                'In the fight is more than base contact: every model within 1" of an enemy counts.',
                'A model that touches a friend who is within 1" of an enemy counts too.',
                'Here all three Roaches touch a Marauder: 3 × 2 = 6 dice.',
                'Each hit gets a normal Armour Roll and does 1 damage. There is no Surge.',
            ],
            ref: 'Part 11, Impact; 8.8.1',
        },
        extra: {
            title: 'Words in capitals',
            points: [
                'A word in capitals on a card is a keyword. It always means the same thing.',
                'The glossary in Part 11 of the rulebook explains them all.',
            ],
            ref: '2.6.1, Part 11',
        },
        quiz: {
            for: 'zerg',
            question:
                'Suppose one Roach ended 1.5" from the Marauders, but it touches a Roach that is in contact with them. How many dice do the three Roaches roll?',
            options: [
                {
                    text: '4 dice',
                    why: 'Not quite. The third Roach is not within 1", but it touches a friend who is, so it rolls too.',
                },
                {
                    text: '6 dice',
                    correct: true,
                    why: 'Right. Touching a friend who is in the fight is enough, so all three roll 2 dice.',
                },
            ],
        },
    },
    {
        id: 'shoot-back',
        chapter: 'assault',
        title: 'The Marauders fire back',
        text: [
            'Your Marauders are engaged, but they may still shoot at the unit they are fighting. Their Quad K12 is made for this: its Surge works on Armoured, and so does PIERCE, which makes each die do 2 damage.',
            'This time the Roaches are engaged, so they do get an Evade Roll.',
        ],
        moment: { table: 'charged', damage: { roaches: 1, marauders: 1 } },
        after: { table: 'roachDown', damage: { roaches: 1, marauders: 1 } },
        view: MELEE,
        focus: ['marauders', 'roaches'],
        attack: 'maraudersShoot',
        supply: [3, 3],
        rule: {
            title: 'Surge and Evade',
            points: [
                'Surge: when the target has the tag of your weapon’s Surge type, that many hits skip the Armour Roll.',
                'Evade: the Roaches roll for all 3 dice that are left: 2 that skipped Armour with Surge and 1 failed Armour Roll.',
                '4 damage plus the 1 from before is 5. One Roach has 4 hit points, so it is removed and 1 damage stays.',
                'The defender picks the model, first those furthest from the fight. Two Roaches still count as 1 supply.',
            ],
            ref: '8.7.4, 8.7.5',
        },
    },
    {
        id: 'run',
        chapter: 'assault',
        title: 'The others run',
        text: [
            'Nobody else has a target. Rather than waste the turn, the Zerglings, your Medics and the Queen all run.',
            'You are out of units first again, so you pass and keep the First Player Marker.',
        ],
        moment: { table: 'afterRuns', damage: { roaches: 1, marauders: 1 } },
        focus: ['zerglings', 'medics', 'queen'],
        overlays: [
            {
                kind: 'line',
                from: SPOTS.zerglingsDeployed[0],
                to: SPOTS.zerglingsRun[0],
                tone: 'info',
            },
            {
                kind: 'line',
                from: SPOTS.medicsDeployed[0],
                to: SPOTS.medicsRun[0],
                tone: 'info',
            },
            {
                kind: 'line',
                from: SPOTS.queenDeployed[0],
                to: SPOTS.queenRun[0],
                tone: 'info',
            },
        ],
        supply: [3, 3],
        rule: {
            title: 'Run',
            points: [
                'A run follows the same rules as a move, up to your Speed.',
                'Move in phase 1 and run in phase 2: that is twice the distance in one round.',
                'An engaged unit can’t run.',
            ],
            ref: '8.7.1',
        },
        quiz: {
            for: 'terran',
            question:
                'Could your Medics run and then heal someone in this phase with Medpack?',
            options: [
                {
                    text: 'Yes, abilities are not actions',
                    why: 'Good thinking: using an ability is not an action. But Medpack is printed in the Movement Phase box, so it only works in that phase.',
                },
                {
                    text: 'No, Medpack is for the Movement Phase',
                    correct: true,
                    why: 'Right. The box on the card tells you in which phase an ability works.',
                },
            ],
        },
    },
    {
        id: 'combat',
        chapter: 'combat',
        title: 'Phase 3: Combat',
        text: [
            'Only engaged units act now, and they must fight. That is your Marauders and the Roaches. You hold the marker, so your Marauders strike first.',
            'One Marauder doesn’t touch a Roach yet. Before striking it steps closer. This is called Close Ranks.',
        ],
        moment: { table: 'closedRanks', damage: { roaches: 1, marauders: 1 } },
        view: MELEE,
        focus: ['marauders'],
        overlays: [
            {
                kind: 'line',
                from: SPOTS.maraudersForward[1],
                to: SPOTS.maraudersClosed[1],
                tone: 'info',
            },
        ],
        supply: [3, 3],
        rule: {
            title: 'Who may strike',
            points: [
                'Close Ranks: move the leader up to 3" closer to the enemy it is fighting, then put the others around it. Models already in base contact stay put.',
                'A model strikes when it is within 1" of an enemy, or touches a model of its own unit that is.',
            ],
            ref: '8.8.1',
        },
    },
    {
        id: 'strike',
        chapter: 'combat',
        title: 'Your Marauders strike',
        text: [
            'The dice work just like shooting, but now with the weapon in the Combat Phase box of the card.',
        ],
        moment: { table: 'closedRanks', damage: { roaches: 1, marauders: 1 } },
        after: { table: 'closedRanks', damage: { roaches: 2, marauders: 1 } },
        view: MELEE,
        focus: ['marauders', 'roaches'],
        attack: 'maraudersStrike',
        supply: [3, 3],
        rule: {
            title: 'Close combat',
            points: [
                'Roll to hit, Armour Roll, damage. The order is the same as for shooting.',
                'There is no Evade Roll in close combat, unless the unit is Burrowed or Hidden or an ability gives one.',
                'When a unit is done, take away its Activation Marker.',
            ],
            ref: '8.8',
        },
    },
    {
        id: 'strike-back',
        chapter: 'combat',
        title: 'The Roaches strike back',
        text: [
            'Now it is the Roaches’ turn. There are only two left, so they roll 4 dice instead of 6. Killing a model early pays off.',
        ],
        moment: { table: 'closedRanks', damage: { roaches: 2, marauders: 1 } },
        after: { table: 'closedRanks', damage: { roaches: 2, marauders: 3 } },
        view: MELEE,
        focus: ['roaches', 'marauders'],
        attack: 'roachesStrike',
        supply: [3, 3],
        rule: {
            title: 'End of the phase',
            points: [
                'A Marauder has 5 hit points. With 3 damage you keep both.',
                'All engaged units have fought, so the phase ends. The two units stay locked in combat next round.',
            ],
            ref: '8.8',
        },
    },
    {
        id: 'markers',
        chapter: 'scoring',
        title: 'Phase 4: Scoring',
        text: [
            'First, check who controls each mission marker. A unit has to be within 3" of it, the green circles. Nobody is, so all three stay neutral.',
        ],
        moment: { table: 'closedRanks', damage: { roaches: 2, marauders: 3 } },
        overlays: MARKERS.map(({ at }) => ({
            kind: 'circle',
            at,
            r: 3.63,
            tone: 'good',
        })),
        rule: {
            title: 'What happens in this phase',
            points: [
                'Nobody moves or attacks in the Scoring Phase.',
                'You check the markers, count points, and clean up for the next round.',
            ],
            ref: '8.9',
        },
    },
    {
        id: 'marker-example',
        chapter: 'scoring',
        title: 'Example: who controls it?',
        text: [
            'This picture is not our battle. It shows a later round of another game, so you can practise with a marker that both players want.',
        ],
        example: true,
        moment: { table: 'markerExample' },
        view: { x: 18.6, y: 17.8, size: 15 },
        overlays: [
            {
                kind: 'circle',
                at: [18, 18],
                r: 3.63,
                tone: 'good',
            },
        ],
        rule: {
            title: 'Controlling a marker',
            points: [
                'A unit counts when it is in coherency and a model is within 3" of the marker and can see it. Flying and burrowed units don’t count.',
                'Add up the supply of your units there. The higher total controls the marker. Models don’t matter.',
                'On a tie nothing changes.',
                'A marker stays yours after you leave, until the enemy takes it.',
            ],
            ref: '8.9.1',
        },
        quiz: {
            for: 'terran',
            question:
                'You have Marines (1 supply) and Medics (1 supply) at the marker. The Zerg have a Queen (1 supply). Who controls it?',
            options: [
                {
                    text: 'You',
                    correct: true,
                    why: 'Right. 2 supply beats 1.',
                },
                {
                    text: 'The Zerg',
                    why: 'No. The Queen is big, but only supply counts: she has 1 and you have 2.',
                },
                {
                    text: 'Nobody, it is contested',
                    why: 'That happens on a tie. Here it is 2 against 1, so it is yours.',
                },
            ],
        },
    },
    {
        id: 'points',
        chapter: 'scoring',
        title: 'Count the points',
        text: [
            'Back to our battle. In Frontlines, markers give points from round 2. In round 1 you only score for enemy supply you destroyed.',
            'You killed a Roach, but two Roaches are still 1 supply. So nobody scores: 0 to 0.',
        ],
        moment: { table: 'closedRanks', damage: { roaches: 2, marauders: 3 } },
        supply: [3, 3],
        rule: {
            title: 'Victory points',
            points: [
                'Each mission scores in its own way. Read the mission card together before you start.',
                'Frontlines: 1 point per marker you control, and 2 extra when you took it from your opponent this round.',
                'A lead of 8 points ends this mission at once.',
            ],
            ref: '8.9.2, 8.9.3',
        },
        quiz: {
            question:
                'Next round a second Roach dies, so one is left. Does that score?',
            options: [
                {
                    text: 'Yes, 1 point',
                    correct: true,
                    why: 'Right. One Roach is 0 supply. The unit dropped from 1 to 0, so you destroyed 1 supply.',
                },
                {
                    text: 'No, the unit is still alive',
                    why: 'It is, but its supply dropped from 1 to 0. That counts as 1 supply destroyed.',
                },
            ],
        },
    },
    {
        id: 'cleanup',
        chapter: 'scoring',
        title: 'Clean up',
        text: [
            'Turn the Barracks and Terran Armed Forces face up again. Remove used markers, but leave the damage.',
            'The player with fewer points gets the First Player Marker. It is 0 to 0, so you roll 2 dice each: you 5, the Zerg player 8. They get it for round 2.',
        ],
        moment: { table: 'closedRanks', damage: { roaches: 2, marauders: 3 } },
        supply: [3, 3],
        rule: {
            title: 'End of the round',
            points: [
                'All cards turn face up.',
                'Damage, mission markers and who controls them stay. So do things marked STAY IN PLAY.',
                'Fewest points gets the First Player Marker. Roll 2D6 on a tie.',
            ],
            ref: '8.9.5, 8.9.6',
        },
    },
    {
        id: 'next',
        chapter: 'scoring',
        title: 'You finished your first round',
        text: [
            'You know the whole round now. Every next round works the same way, with more units on the table.',
        ],
        list: [
            {
                title: 'Round 2: more supply',
                text: 'The pool grows from 3 to 4, so each of you can bring in one more unit.',
            },
            {
                title: 'Round 2: markers count',
                text: 'Get units with supply to the markers. The Medics are on their way.',
            },
            {
                title: 'Round 2: stay or leave',
                text: 'The Marauders can fight on, or disengage and give up shooting and charging. A unit with more supply than its enemies can leave without that penalty.',
            },
        ],
    },
];

/** What to put ready before you start; the units come from the scene. */
export const GEAR = {
    cards: {
        terran: 'Cards: Barracks and Terran Armed Forces',
        zerg: 'Card: Zerg Swarm',
    },
    upgrades: { roaches: 'with Burrow Ambush' } as Partial<
        Record<UnitKey, string>
    >,
    terrain: [
        {
            kind: 'ruin',
            count: 4,
            name: 'ruins or walls',
            text: 'Size 2, about 6" long and 1" wide',
        },
        {
            kind: 'grass',
            count: 2,
            name: 'patches of Grass',
            text: 'Size 2, about 3" by 3"',
        },
    ],
    table: [
        'A 36 × 36 inch battlefield with 3 mission markers',
        'The Abandoned Camp deployment card and the Frontlines mission card, Skirmish side',
        'A tape measure in inches, about 12 six-sided dice, and the First Player, Activation and Damage Markers',
    ],
} as const;

export const stepIndex = (id: string | null | undefined): number =>
    Math.max(
        0,
        STEPS.findIndex((step) => step.id === id),
    );

export const chapterStart = (chapter: ChapterKey): number =>
    STEPS.findIndex((step) => step.chapter === chapter);

/** The four phases on one screen, for the end of the tutorial. */
export const ROUND_SUMMARY = [
    {
        phase: '1. Movement',
        text: 'Take turns: deploy, move, disengage or hold. First to pass takes the marker.',
    },
    {
        phase: '2. Assault',
        text: 'Take turns: shoot, charge, run or hold. First to pass takes the marker.',
    },
    {
        phase: '3. Combat',
        text: 'Engaged units take turns to fight. They have to.',
    },
    {
        phase: '4. Scoring',
        text: 'Check markers, count points, turn cards face up, pass on the First Player Marker.',
    },
];
