import type { AttackScript } from '@/lib/learn/dice';

/**
 * Playing the tutorial with two people: one is Terran, the other Zerg. Every step has its own
 * text here that speaks to both, and says who does what at the table, in order. The rules,
 * questions, dice and table are the same as for one player.
 */
export type Side = 'terran' | 'zerg';

/** One player, two players at one screen, or two players with a screen each. */
export const MODES = [
    {
        key: 'solo',
        hotkey: 'S',
        name: '1 player',
        text: 'You are Terran. We play the Zerg.',
    },
    {
        key: 'shared',
        hotkey: 'D',
        name: '2 players, one screen',
        text: 'One picks Terran, the other Zerg. Read along together.',
    },
    {
        key: 'terran',
        hotkey: 'T',
        name: '2 players, I am Terran',
        text: 'Your opponent opens this page on their own phone.',
    },
    {
        key: 'zerg',
        hotkey: 'Z',
        name: '2 players, I am Zerg',
        text: 'Your opponent opens this page on their own phone.',
    },
] as const;

export type Mode = (typeof MODES)[number]['key'];

export const isMode = (value: unknown): value is Mode =>
    MODES.some((mode) => mode.key === value);

/** How the page names a player: "You" when it is the person holding this screen. */
export const playerName = (side: Side, mode: Mode): string =>
    side === mode || (mode === 'solo' && side === 'terran')
        ? 'You'
        : side === 'terran'
          ? 'Terran player'
          : 'Zerg player';

/** An attack with the players named for this screen. */
export const nameSides = (script: AttackScript, mode: Mode): AttackScript => {
    const rename = (who: string) =>
        playerName(who === 'You' ? 'terran' : 'zerg', mode);

    return {
        ...script,
        attacker: rename(script.attacker),
        defender: rename(script.defender),
    };
};

export type Turn = { side: Side; do: string[] };
export type Duo = { text: string[]; turns?: Turn[] };

/** By step id. */
export const DUO: Record<string, Duo> = {
    welcome: {
        text: [
            'One of you leads the Terran, the other the Zerg. Together you play the first round of a game, one move at a time.',
            'Each step tells both of you what to do and explains the rule behind it. With a screen each, go to the next step together.',
        ],
        turns: [
            {
                side: 'terran',
                do: ['Collect the Terran units and cards from the list below.'],
            },
            {
                side: 'zerg',
                do: ['Collect the Zerg units and cards from the list below.'],
            },
        ],
    },
    round: {
        text: [
            'This is how every game works. In this first round you follow the example, so the dice are already rolled for you.',
        ],
    },
    card: {
        text: [
            'Every unit has a card. The top row says how it moves and survives. The boxes below say what it can do in each phase.',
        ],
        turns: [
            {
                side: 'terran',
                do: ['Show the Marine card and find these numbers on it.'],
            },
            {
                side: 'zerg',
                do: [
                    'Find the same numbers on your Zergling card. Compare: who is faster, who is tougher?',
                ],
            },
        ],
    },
    battlefield: {
        text: [
            'You see the table from above. The Terran player sits at the bottom edge, the Zerg player at the top. The three numbered circles are the mission markers you fight over.',
            'The mission is Frontlines: from round 2, each marker you control gives 1 point every round. Destroyed enemy supply gives points from round 1.',
        ],
        turns: [
            {
                side: 'terran',
                do: [
                    'Put the three mission markers on the middle line: one in the centre, the others 6" from the sides.',
                ],
            },
            {
                side: 'zerg',
                do: ['Put down the ruins and Grass as on the map.'],
            },
        ],
    },
    supply: {
        text: [
            'The table starts without units. They all wait in Reserves and arrive during the game, like in StarCraft.',
            'The mission card says how much supply each of you may have on the table: 3 in round 1, and 1 more each round after that.',
        ],
        turns: [
            {
                side: 'terran',
                do: ['Keep all your units next to the table for now.'],
            },
            {
                side: 'zerg',
                do: ['Keep all your units next to the table for now.'],
            },
        ],
    },
    'roll-off': {
        text: [
            'You both roll 2 dice and add them up. In our example the Terran player rolls 9 and the Zerg player 6.',
            'The winner gives the First Player Marker to either player. The Terran player keeps it, and decides to start.',
        ],
        turns: [
            { side: 'terran', do: ['Take the First Player Marker.'] },
            { side: 'zerg', do: ['Nothing yet. You take the second turn.'] },
        ],
    },
    movement: {
        text: [
            'You take turns. On your turn you pick one unit and it does one action. Then the other player does the same.',
        ],
        turns: [
            { side: 'terran', do: ['You go first. Get your Marines ready.'] },
            { side: 'zerg', do: ['You go second. Get your Roaches ready.'] },
        ],
    },
    deploy: {
        text: [
            'The Terran player starts. One Marine is the Leading Model, the one with the bright ring. It starts at the table edge and moves up to 4 inches, its Speed.',
            'The other five go around it. You don’t measure their path. They only have to end close enough to the leader.',
        ],
        turns: [
            {
                side: 'terran',
                do: [
                    'Move your leader 4" in from the middle of your edge.',
                    'Put the other five completely within 3" of the leader, three of them as far forward as you can.',
                    'Put an Activation Marker next to the unit.',
                ],
            },
            {
                side: 'zerg',
                do: ['Check that all Marines are within 3" of their leader.'],
            },
        ],
    },
    ambush: {
        text: [
            'The Zerg player answers with Roaches. Their Burrow Ambush upgrade puts them up to 18 inches from their own edge, straight into the middle.',
            'That is much further than their Speed of 4. Cards often break the normal rules, and then the card is right.',
        ],
        turns: [
            {
                side: 'zerg',
                do: [
                    'Put your three Roaches in a row, 18" from your edge, from marker 5 towards marker 2.',
                    'Measure to the Marines. Every Roach must be more than 10" away.',
                    'Put an Activation Marker next to the unit.',
                ],
            },
            {
                side: 'terran',
                do: ['Check the distance. You can do nothing about it yet.'],
            },
        ],
    },
    marauders: {
        text: [
            'Marauders are good against armoured targets like Roaches. The Terran player deploys them, 4 inches in.',
            'Then the Barracks card gives them an extra 2 inch move with Go! Go! Go!. It costs 1 CP, so that card turns face down.',
        ],
        turns: [
            {
                side: 'terran',
                do: [
                    'Deploy your two Marauders 4" in, on the side of marker 2, next to the Marines.',
                    'Say “Go! Go! Go!” and turn the Barracks card face down.',
                    'Move the front Marauder 2" forward and put the other one just in front of it, within 3". Add an Activation Marker.',
                ],
            },
            {
                side: 'zerg',
                do: [
                    'Look at your Zerg Swarm card. You can pay for abilities in the same way.',
                ],
            },
        ],
    },
    'all-in': {
        text: [
            'You keep taking turns: Zerglings, Medics, and the Queen last.',
            'Both of you now have 3 supply on the table, which is the limit for this round.',
        ],
        turns: [
            {
                side: 'zerg',
                do: [
                    'Deploy your 12 Zerglings on the side of marker 1, behind the ruin, so the Marines can’t see them.',
                ],
            },
            {
                side: 'terran',
                do: [
                    'Deploy your Medics next to the Marines, on the side of marker 1.',
                ],
            },
            {
                side: 'zerg',
                do: [
                    'Deploy your Queen in the middle of your edge, up to 4" in.',
                ],
            },
        ],
    },
    passing: {
        text: [
            'The Terran player has no units left to use, so they pass first and take the First Player Marker. The Zerg player has nothing left either and passes too. The Movement Phase is over.',
            'You may also pass while you still have units left. It gives you the marker, but those units do nothing more in this phase.',
        ],
        turns: [
            {
                side: 'terran',
                do: ['Say “pass” and keep the First Player Marker.'],
            },
            { side: 'zerg', do: ['Say “pass”.'] },
        ],
    },
    assault: {
        text: [
            'Again you take turns, one unit and one action at a time. The Terran player has the marker and goes first: the Roaches are close, so they want to shoot before the Roaches charge.',
        ],
        turns: [
            {
                side: 'terran',
                do: ['Pick your Marines. They are going to shoot.'],
            },
            {
                side: 'zerg',
                do: ['Your Roaches are next. Think about who to charge.'],
            },
        ],
    },
    target: {
        text: [
            'The Marines aim at the Roaches. Their C-14 Rifle reaches 12 inches. Measure from the edge of each Marine’s base to the nearest Roach.',
        ],
        turns: [
            {
                side: 'terran',
                do: [
                    'Measure from each Marine to the nearest Roach. Three of them are within 12".',
                ],
            },
            {
                side: 'zerg',
                do: ['Watch the measuring. You both have to agree.'],
            },
        ],
    },
    shoot: {
        text: [
            'Every attack works like this: the attacker rolls to hit, the defender rolls to save, and the dice that are left do damage.',
            'Roll your own dice to practise, but use the results on the screen. Then your table stays the same as the example.',
        ],
        turns: [
            {
                side: 'terran',
                do: [
                    'Roll 6 dice to hit, and one die in another colour for Surge.',
                ],
            },
            {
                side: 'zerg',
                do: [
                    'Roll one Armour die for each hit.',
                    'Put 1 damage next to your Roaches.',
                ],
            },
        ],
    },
    charge: {
        text: [
            'Now the Roaches charge the Marauders. A charge is Speed plus one die: 4 + D6. They need 7 inches, so a 3 or higher.',
            'The Terran player reacts with Concussive Shells, printed on the Marauder card. It takes 2 off the Roaches’ Speed and costs 1 CP. Now they need a 5.',
            'The roll is a 6. That is 2 + 6 = 8 inches, and they reach the Marauders.',
        ],
        turns: [
            {
                side: 'zerg',
                do: ['Say that your Roaches charge the Marauders.'],
            },
            {
                side: 'terran',
                do: [
                    'React: say “Concussive Shells” and turn Terran Armed Forces face down.',
                ],
            },
            {
                side: 'zerg',
                do: [
                    'Roll one die. In our example it is a 6.',
                    'Move your leader into contact with the front Marauder and put the other two against that Marauder too.',
                ],
            },
        ],
    },
    impact: {
        text: [
            'Roaches have Devastating Charge: IMPACT (2) 4+. Right after a successful charge, each Roach in the fight rolls 2 extra dice that hit on 4+.',
        ],
        turns: [
            { side: 'zerg', do: ['Roll 6 dice: 2 for each Roach.'] },
            {
                side: 'terran',
                do: [
                    'Roll one Armour die for each hit.',
                    'Put 1 damage next to your Marauders.',
                ],
            },
        ],
    },
    'shoot-back': {
        text: [
            'The Marauders are engaged, but they may still shoot at the unit they are fighting. Their Quad K12 is made for this: its Surge works on Armoured, and so does PIERCE, which makes each die do 2 damage.',
            'This time the Roaches are engaged, so they do get an Evade Roll.',
        ],
        turns: [
            {
                side: 'terran',
                do: ['Roll 6 dice to hit and one Surge die.'],
            },
            {
                side: 'zerg',
                do: [
                    'Roll Armour for the hits that Surge leaves you, then Evade for everything that got through.',
                    'Remove the Roach on the side of marker 2. The unit keeps 1 damage.',
                ],
            },
        ],
    },
    run: {
        text: [
            'Nobody else has a target. Rather than waste the turn, the Zerglings, the Medics and the Queen all run.',
            'The Terran player is out of units first again, so they pass and keep the First Player Marker.',
        ],
        turns: [
            {
                side: 'zerg',
                do: [
                    'Run your Zerglings about 4" forward, still behind the ruin.',
                ],
            },
            {
                side: 'terran',
                do: ['Run your Medics about 4" forward.'],
            },
            { side: 'zerg', do: ['Run your Queen about 4" straight ahead.'] },
            { side: 'terran', do: ['Pass, and keep the First Player Marker.'] },
        ],
    },
    combat: {
        text: [
            'Only engaged units act now, and they must fight. That is the Marauders and the Roaches. The Terran player has the marker, so the Marauders strike first.',
            'One Marauder doesn’t touch a Roach yet. Before striking it steps closer. This is called Close Ranks.',
        ],
        turns: [
            {
                side: 'terran',
                do: [
                    'Move the Marauder at the back against the nearest Roach. The other one stays put.',
                ],
            },
            { side: 'zerg', do: ['Your Roaches strike after this.'] },
        ],
    },
    strike: {
        text: [
            'The dice work just like shooting, but now with the weapon in the Combat Phase box of the card.',
        ],
        turns: [
            { side: 'terran', do: ['Roll 4 dice: 2 for each Marauder.'] },
            {
                side: 'zerg',
                do: [
                    'Roll one Armour die for each hit.',
                    'Your Roaches now have 2 damage.',
                ],
            },
        ],
    },
    'strike-back': {
        text: [
            'Now it is the Roaches’ turn. There are only two left, so they roll 4 dice instead of 6. Killing a model early pays off.',
        ],
        turns: [
            { side: 'zerg', do: ['Roll 4 dice: 2 for each Roach.'] },
            {
                side: 'terran',
                do: [
                    'Roll one Armour die for each hit.',
                    'Your Marauders now have 3 damage.',
                ],
            },
        ],
    },
    markers: {
        text: [
            'First, check who controls each mission marker. Nobody is within 3" of one, so all three stay neutral.',
        ],
        turns: [
            {
                side: 'terran',
                do: [
                    'Measure 3" around marker 5. None of your units is in it.',
                ],
            },
            {
                side: 'zerg',
                do: ['Do the same around markers 1 and 2.'],
            },
        ],
    },
    'marker-example': {
        text: [
            'This picture is not your battle. It shows a later round of another game, to practise. Leave your own units where they are.',
        ],
    },
    points: {
        text: [
            'Back to your battle. In Frontlines, markers give points from round 2. In round 1 you only score for enemy supply you destroyed.',
            'A Roach died, but two Roaches are still 1 supply. So nobody scores: 0 to 0.',
        ],
    },
    cleanup: {
        text: [
            'All cards turn face up again. Remove used markers, but leave the damage.',
            'The player with fewer points gets the First Player Marker. It is 0 to 0, so you both roll 2 dice. In our example the Terran player rolls 5 and the Zerg player 8.',
        ],
        turns: [
            {
                side: 'terran',
                do: ['Turn Barracks and Terran Armed Forces face up.'],
            },
            {
                side: 'zerg',
                do: ['Take the First Player Marker for round 2.'],
            },
        ],
    },
    next: {
        text: [
            'You both know the whole round now. Your table is ready for round 2, so play on with your own choices and your own dice.',
        ],
        turns: [
            {
                side: 'zerg',
                do: ['You have the marker: choose who takes the first turn.'],
            },
            {
                side: 'terran',
                do: ['Decide if your Marauders stay in the fight.'],
            },
        ],
    },
};
