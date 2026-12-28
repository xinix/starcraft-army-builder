# StarCraft TMG Army Builder: project notes

Laravel 13 + Inertia 3 + Vue 3.5 (TypeScript) + Tailwind 4, based on the official Laravel Vue starter kit. Follow the framework conventions (Pint `laravel` preset, Larastan level 7, Vite+ lint and format) and the existing code style.

## Design rule: every page looks like StarCraft II

All pages, including future ones, must have the stylized StarCraft II game interface look. No page may fall back to the plain starter kit look.

- **Layout.** Every Inertia page uses `resources/js/layouts/GameLayout.vue`, either directly or through a layout that wraps it (`AuthLayout`, `settings/Layout`). `app.ts` makes GameLayout the default, so a new page gets it without extra work. The builder (`armies/Builder`), play mode (`armies/Play`), the tutorial (`Learn`) and `Welcome` draw their own game chrome.
- **Styling.** Game chrome lives in `resources/css/builder.css`, scoped under the `.sc` root class. Reuse its building blocks before writing new CSS: `topbar`, `menu-btn`, `dialog` + `dialog-title` (framed panels), `menu-item` (stacked menu buttons), `sec-h` (section headings), `card`, `cmd` (command card buttons), `hint`, `toast`.
- **Palette.** Use the game variables, never fixed greys: `--sc-accent`, `--sc-accent2`, `--glow`, `--panel`, `--panel2`, `--edge`, `--edge-hi`, `--text`, `--sc-muted`, plus `--mineral`, `--gas`, `--warn`, `--bad` and the slot colours (`--core`, `--elite`, `--support`, `--air`, `--hero`). Race themes switch through `data-race` on the `.sc` root: blue Terran, purple Zerg, gold Protoss.
- **Type.** Orbitron (`--head`) for titles and numbers, Rajdhani (`--font`) for everything else. Titles are uppercase with wide letter spacing.
- **Shapes.** Chamfered corners via `clip-path`, thin bright borders, inner glow on hover and selection. No rounded corners and no light backgrounds.
- **shadcn-vue components** (buttons, inputs, dialogs) are re-themed inside the shell by the token mapping at the end of `builder.css`. Use them for forms; don't restyle them per page.
- **Keyboard.** The game is played from the keyboard: give new screens hotkeys where it makes sense, shown as yellow key badges (`.k`, `.hk`), and let Esc close or go back. The command card grid works by key position (`event.code`, `GRID_CODES`), so it keeps its shape on QWERTZ and AZERTY; show its letters through `useKeyboardLayout()`, never hard-coded. Mnemonic menu keys (A for Saved armies, P for Print) stay on `event.key`.
- **Card art.** Archon gave permission (14/12/2026) to show their printed cards. The images in `public/cards` are cut from the P2P card sheets by `scripts/extract-card-art.py` (unit and token cards: both sides plus a portrait; tactical and faction cards: both sides plus an illustration thumbnail; mission cards: Standard and Skirmish side; deployment cards: each layout plus `-map.webp`, the battlefield alone, which the deployment tile shows inverted as a dark tactical map) and are referenced through `resources/js/lib/cardArt.ts`. Put art in the existing `.art` boxes with `CardArt.vue`, which keeps the abbreviation on top and falls back to the `GameIcon.vue` glyph; tactical and faction thumbnails are cut out onto a transparent background and fit the box (`--thumbs` redoes only those), and show whole cards in the card viewer (`CardViewerDialog.vue`, hotkey I). Credit Archon and Blizzard wherever a whole card is shown. Use only art from Archon's card sheets, and keep images as WebP. `cardArt.test.ts` checks that every catalog card has its images, so a new unit or card needs a line in the script's page map.
- **Print exception.** The printable army sheet (`armies/Print`) keeps the game shell on screen, but the sheet itself is white paper with dark ink, so a printout doesn't use a cartridge of ink. It still uses Orbitron/Rajdhani, chamfered stat boxes and the race colour (`--ink-accent`). Anything meant for paper follows this pattern.

## Play mode

`/play` tracks a game at the table, phone first. It must keep working without a connection (games are played in basements), so nothing in a game may wait for the server.

- **Where things live.** `resources/js/lib/play/`: `roster.ts` (army to units and cards), `game.ts` (state and rules, plain data and functions, fully tested), `scoring.ts` (every mission's Standard and Skirmish scoring), `storage.ts` (localStorage), `offline.ts` (saving the page and pictures). `usePlay.ts` ties them to the page; styles are in `resources/css/play.css` (`pm-` prefix). Every change to a game goes through `change()`, which also stores it and keeps undo steps.
- **Offline.** The page saves itself with the Cache API and `public/sw.js` only reads from it: `/play` always opens from the saved copy when there is one, so after a deploy a player sees the new version on the second visit. The saved page is fetched without cookies; keep personal data off `/play` with no army. The service worker must leave all other pages alone.
- **Continue game.** The homepage shows a button to `/play` while `gameInProgress()` finds an unfinished game on the device. Link to `/play` with a normal `<a>`, not an Inertia `Link`, so the service worker can open the saved page.
- **Game state.** `Game.version` guards saved games. When the shape changes, raise it and convert or drop older ones in `savedGame()`.
- **New data.** A new unit or token needs `supply_brackets` in `unit_profiles.json` (up to how many models, which supply, as printed). A new mission needs its scoring in `scoring.ts`. Tests fail when either is missing.
- **Numbers** are set in Rajdhani here, because Orbitron's 7, 1 and 0 are hard to read across a table.
- It tracks the player's own army only (decided 26/12/2026); opponents use their own phone.

## Learn to play

`/learn` (`pages/Learn.vue`) guides new players through the first round of an example game (asked by Nico 28/12/2026). The story is plain data in `resources/js/lib/learn/`: `steps.ts` (texts, rules with their rulebook part, questions), `scene.ts` (the table and every unit position in inches) and `dice.ts` (fixed dice rolls, worked out with the real attack rules). Components are in `components/learn/`, styles in `resources/css/learn.css` (`lt-` prefix, on top of the `pm-` blocks). `learn.test.ts` checks the example against the card data and the rules: speeds, coherency, ranges, line of sight, dice and damage. When a card or rule changes, the test shows which step to rewrite. Explain rules in our own words, don't copy the rulebook.

Two people can play it too (asked by Nico 28/12/2026): `duo.ts` holds, for every step, a text that speaks to both players and who does what (`turns`), and the modes (one player, one shared screen, or a screen each as Terran or Zerg; the two screens are not connected). A new step needs an entry there. In `steps.ts`, "you" is the Terran player; questions say whose they are with `for`. Units may only change place in a step that has them in `focus` and tells about it; a picture from outside the story is its own step with `example: true`.

## Sharing by QR code

The QR code of a shared list (`armies/Shared`, `ShareDialog.vue`) holds its public link, so any camera app opens it. The app's own scanner is the page `/scan` (`armies/Scan.vue`, decoder `jsqr`, loaded only there); `lib/scanCode.ts` accepts only this site's share links. "Add to my armies" copies the list to the account (`SharedArmyListCopyController`), or for guests to the browser (`lib/deviceArmies.ts`), because new players must be able to join without an account. The copy is independent of the original: later edits and stopping the share don't touch it.

## Homepage news

Every release with new features is announced under "What's new" on the homepage (asked by Nico 26/12/2026). Add an item at the top of `NEWS` in `resources/js/lib/news.ts` together with the changelog entry: a short title, one or two plain sentences and, for a big feature, up to four `points`. Leave out fixes. `news.test.ts` fails when a changelog release with a "✨ New" section has no item.

## Rules and data

- Card data: `database/data/*.json`, loaded by `CardCatalogSeeder`. Tactical and faction cards carry the abilities printed on their rules side (`abilities`: phase, name, type, cost, text), extracted from the P2P PDFs. Edit the JSON, then run `php artisan db:seed --class=CardCatalogSeeder`.
- Stat cards: `database/data/unit_profiles.json` holds stats, weapons and abilities per phase for every unit (`units`), the weapons and abilities each upgrade adds (keyed by upgrade name, so renaming an upgrade in `units.json` means renaming it here too), token cards (`tokens`) and which unit, faction or tactical card brings each token (`links`). The data was extracted from the Archon card sheet PDFs; the merge of chosen upgrades into a unit's card is in `resources/js/lib/armySheet.ts`.
- Preset armies: `database/data/preset_armies.json` holds the rulebook's example armies (p. 108-113). Units are named by slug, model count and upgrade names, never by id; `resources/js/lib/presets.ts` resolves them. `PresetArmiesTest` and `presets.test.ts` check that every name still matches the catalog, so renaming a unit or upgrade means updating the presets too.
- Army building rules exist twice and must stay in step, with the same messages: `app/Support/Army/ArmyValidator.php` (decides on save) and `resources/js/lib/armyRules.ts` (live feedback).
- Cached values must be plain arrays: Laravel 13 refuses to unserialize objects from the cache (see `CardCatalog::plain()`).
