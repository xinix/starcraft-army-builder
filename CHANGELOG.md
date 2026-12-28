# Changelog

What's new in the StarCraft TMG Army Builder. Versions follow `package.json`; dates are DD/MM/YYYY.

## v0.12.0 - 28/12/2026

### ✨ New

- **Continue game on the homepage** (P): while a game is running on your device, the homepage shows a button that takes you straight back into play mode, with the army, round, phase and score. It goes away when the game is finished.

## v0.11.0 - 28/12/2026

### ✨ New

- **Learn to play with two players**: one plays Terran, the other Zerg, and every step tells each player what to do at the table. Share one screen, or open the tutorial on two phones and pick your own side.

### 🎨 Changes

- **What you need**: the tutorial now starts with a list of the units, cards and terrain, instead of a picture from the middle of the battle.
- **Burrow, Evade and Impact explained**: what a burrowed unit can and can't do, when you get an Evade Roll and which models roll Impact dice, with two new questions.

### 🐛 Fixes

- **Units no longer jump in the Scoring Phase**: the tutorial first shows your own battle. The example with a mission marker is now a separate step, marked as another game.

## v0.10.0 - 28/12/2026

### ✨ New

- **Learn to play**: a guided tutorial for new players, on the homepage (L) and in the builder menu (T). It plays the first round of an example game, Terran against Zerg, one step at a time.
    - **Battle map**: every step shows the table from above, with units that move, distances, coherency and lines of sight.
    - **Dice, step by step**: roll five example attacks and see how hits, Surge, armour, evade and damage work.
    - **Rules in plain words**: each step explains the rule behind it and names the part of the rulebook, with short questions to test yourself.
    - **Play along**: tips for doing the same with your own miniatures. It works on a phone and remembers where you left off.

## v0.9.0 - 26/12/2026

### ✨ New

- **Share an army with your opponent by QR code**: build both armies, show the QR code (Menu, Share this army) and the other player adds the army to their own armies.
    - **Add to my armies**: the page of a shared army has a button that keeps a copy. With an account it goes to your saved armies; without one it is kept on your device under My armies in the menu, ready to play or to open in the builder.
    - **Scan army code** (C): scan the code from the menu, the homepage, Saved armies or play mode. A phone's own camera app works too, and you can pick a photo of the code when the camera is blocked.

### 🎨 Changes

- **Bigger QR code on phones**: the share window shows the code as large as the screen allows, so it scans from across the table.

## v0.8.2 - 26/12/2026

### 🎨 Changes

- **What's new on the homepage**: the homepage now lists the latest features, starting with play mode, with the version and date each one arrived.

## v0.8.1 - 26/12/2026

### 🐛 Fixes

- **Top bar on laptops and small windows**: the step tabs (Faction, Buildings, Recruit, Scenario) no longer break over two lines, and the Menu button no longer falls off the right side of the window.

## v0.8.0 - 26/12/2026

### ✨ New

- **Play mode**: open an army and choose Play this army in the menu (Y), or on a shared army's page, to use it at the table. It is made for a phone first; a tablet shows your units next to the rest and a laptop keeps the score in view.
    - **Units**: speed, armour, evade, shield and hit points at a glance, with this phase's weapons and abilities. Open a unit for its full card, damage, lost models and supply. Mark units as deployed, activated, engaged and fought; the supply pool is checked for you.
    - **Abilities**: everything your faction, buildings and units can do in this phase. Using a unit's ability asks which cards you exhaust for it.
    - **Scenario and score**: play any of the 8 scenarios and any deployment, Skirmish or Standard, not only the ones in your list. Mission markers, destroyed supply and each scenario's own scoring add up to victory points per round, with early wins and the end of the game.
    - **Works without internet**: opening play mode saves your army, its cards and every scenario on your device. Your game is saved after every tap, so you can close or reload the page and continue. Undo takes back mistakes.
    - It tracks your own army. Your opponent uses their own phone and army.

### 🐛 Fixes

- **Point Defense Drone**: its stat card now comes with Raynor's Raiders, whose Rapid Ingress ability sets it, instead of with the Orbital Command.

## v0.7.1 - 25/12/2026

### 🐛 Fixes

- **Combat tags for the Queen and Sentry**: both units were missing the combat tags printed on their cards. The Queen now shows Armoured, Biological, Psionic, Ground and the Sentry Light, Mechanical, Psionic, Ground on the army sheet.

## v0.7.0 - 15/12/2026

### ✨ New

- **Duplicate a saved army**: in Saved armies, press Duplicate (or D) to copy a list, named "<name> (copy)", with the same faction, cards, units, upgrades, missions and deployments. The copy is private, even if the original has a public link, and counts toward your army limit.

### 🐛 Fixes

- **Saving updates your army instead of adding a copy**: after the first save of a new army, every later save created another army in Saved armies. Saving now updates the army you have open, and the builder stays on the step you saved from.

## v0.6.0 - 14/12/2026

### ✨ New

- **Printed scenario cards**: on step 4, switch between Summary and Printed cards (or press the CARDS command). Your missions show the printed card for the chosen engagement scale, your deployments the full printed card. Click a selected card again, or press I, to open it in the card viewer; a deployment card also shows the layout on its other side.
- **Duplicate a unit**: select a unit and press Duplicate (in the command card or the selection panel) to add a copy with the same composition and upgrades. Unique units can't be copied, and the copy is refused when slots or minerals run out.

### 🎨 Changes

- **Deployment maps**: deployment cards now show the battlefield from the printed card as a dark tactical map, with deployment zones, numbered mission markers and every distance. Below it: table size in inches and centimetres, and the layout on the other side of the card.

## v0.5.0 - 14/12/2026

### ✨ New

- **Archon's cards in the builder**, shown with Archon's permission. Unit tiles and the selection panel show the miniature from the unit card, and tactical and faction cards show their illustration.
- **Card viewer**: press I (or click the portrait, or View card under the faction card) to see the printed card. Flip between the stat and upgrade sides with the arrow keys, and see token cards that come with it, such as the Reaver's Scarabs or the Khalai Pylon.
- **Ability text**: select a unit or tactical card to read its special abilities in the selection panel, with phase, Active, Reaction or Passive, cost and the full rules text. A unit also lists what its chosen upgrades add; hover an upgrade name with a dotted underline to read its ability. Hover a unit, tactical, faction or upgrade command to see the same abilities in its tooltip. All 47 tactical cards and 12 faction cards now carry their printed abilities.
- **View card button**: the selection panel has a View card button (I) next to the unit or card name, and the command tooltip shows "I · View card". Pressing I while you hover a command opens that command's card.

### 🎨 Changes

- **Tile art**: tactical and faction illustrations are cut out from the card's light background and fit inside their box, and every tile shows its abbreviation on top of the art again.

## v0.4.3 - 13/12/2026

### 🐛 Fixes

- **Print any army, saved or not**: preset armies and other unsaved armies can now be printed or saved as a PDF from the menu (P). Before, the print option only appeared once an army was saved. Guests can print too, without an account.

## v0.4.2 - 13/12/2026

### 🐛 Fixes

- Armies with two units of the same type that share an upgrade, such as two Stalkers that both take Path of Shadows, can be saved again. Before, saving failed with "field has a duplicate value" messages; this also affected the Protoss Starter preset.

## v0.4.1 - 13/12/2026

### 🐛 Fixes

- v0.4.0 didn't reach the website because an automatic code check failed. This release publishes it: the new homepage, community stats and Ko-fi support.

## v0.4.0 - 13/12/2026

### ✨ New features

- **A real homepage**: a short introduction to the builder, the four steps of building an army, and how the video game style controls work. It also says plainly that the builder works best on a desktop or laptop with a keyboard.
- **Community stats**: see how many commanders use the builder, how many armies they have built and shared, the split between Skirmish and Standard, armies per race and faction, and the most popular heroes and units.
- **Support the site**: the builder is free and fan-made, and will stay free. If it's useful to you, you can now support the hosting costs with a voluntary contribution on Ko-fi.

### 🔧 Improvements

- **Land on the homepage after logging in**, registering or verifying your email, with quick links to the builder and your settings.

## v0.3.0 - 13/12/2026

### ✨ New features

- **Preset armies**: load one of the six example armies from the rulebook (pages 108-113) from the menu (E): the Terran, Zerg and Protoss Starter and Founders Edition Starter armies. Each comes with its units, upgrades, tactical cards, missions and deployments, and opens as a new army you can change and save. Works without an account.
- **Up-to-date costs**: the preset list shows each army's minerals and gas at current prices. Three of the rulebook armies were printed at older prices and now come in 20 to 50 minerals over the Skirmish limit; they load as printed, so you can decide what to cut.

## v0.2.1 - 13/12/2026

### 🔧 Improvements

- **New app icon**: the browser tab and phone home screen now show the Army Builder's own icon, three stacked chevrons on a dark panel, instead of the default Laravel logo.

## v0.2.0 - 13/12/2026

The builder now works on phones and tablets.

### ✨ New features

- **Build on your phone or tablet**: the builder fits small screens. The bottom console shows one panel at a time (Commands, Selected and Army slots), with large buttons that are easy to tap. On tablets the step tabs move to a second line so everything stays on screen.
- **Made for touch**: on touch screens the hotkey letters and keyboard tips are hidden, and the instructions tell you what to tap instead.
- **Remove button**: selected tactical, mission and deployment cards now have a Remove button, so you don't need the Delete key.

### 🔧 Improvements

- **Every page fits a phone**: the menu, Saved armies, Share, Settings, shared armies and the print preview all adapt to small screens. Printing still uses the full A4 layout.
- **Hotkey letters match your keyboard everywhere**: the race, faction and game-size keys and the unit size keys now follow your keyboard layout too.
- **Fan-made notice**: the homepage now says this is an unofficial, fan-made army builder, and who owns StarCraft and the tabletop game.

## v0.1.0 - 13/12/2026

The first release: build, save, share and print armies for StarCraft: Tabletop Miniature Game, in an interface styled after the StarCraft II game console.

### ✨ New features

- **Army builder in four steps**: pick your faction card and game size (Skirmish, 1000 minerals, or Standard, 2000 minerals), add tactical cards within your vespene gas, recruit units within your minerals and army slots, then choose two missions and two deployments. All 12 factions, 47 tactical cards and 45 units from Archon's card sheets are in, with prices from the 11.2026 cost table.
- **Live rules check**: the builder tells you straight away when an army breaks a rule, such as too much gas, no free slots, a second copy of a Unique card, or a missing Creep or Virus card for factions that need one.
- **Play it from the keyboard**: every card sits on a 3 × 5 command card with its own hotkey, F1 to F4 switch steps, and F10 opens the menu.
- **Card details on hover**: point at a command card button to see the full card: tags, slots, unit sizes and costs, upgrades, mission and deployment stats, and why a card can't be added right now.
- **Save your armies**: log in to save up to 24 armies and pick them up later from the Saved armies window in the menu (A).
- **Share an army**: create a public link with a QR code for any saved army. Anyone with the link can view it, and copy it into their own builder. You can stop sharing at any time.
- **Print or save as PDF**: print a saved or shared army. Page one lists your cards and what they cost; the pages after it hold a stat card for every unit, with your upgrades worked in, plus the tokens your army can summon, like Scarabs or the Point Defense Drone.
- **Keyboard layouts**: QWERTZ and AZERTY keyboards get the same command grid as QWERTY, because hotkeys follow key positions. Pick your layout in Settings > Keyboard so the buttons show the right letters, or leave it on Automatic.
- **App version** in the header, next to the logo.

### 🔧 Improvements

- **StarCraft II look everywhere**: login, registration and settings pages now match the builder, and logging in takes you straight to the builder.
- **Easier-to-read hotkeys**: hotkey letters are larger and use a clearer font, so an A no longer looks like an R.
- **Console and menu animations**: the console slides up from the bottom when you open the builder, and the menu switches on like an old TV screen. Both are skipped if your system is set to reduce motion.
