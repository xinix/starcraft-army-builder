# StarCraft TMG Army Builder: project notes

Laravel 13 + Inertia 3 + Vue 3.5 (TypeScript) + Tailwind 4, based on the official Laravel Vue starter kit. Follow the framework conventions (Pint `laravel` preset, Larastan level 7, Vite+ lint and format) and the existing code style.

## Design rule: every page looks like StarCraft II

All pages, including future ones, must have the stylized StarCraft II game interface look. No page may fall back to the plain starter kit look.

- **Layout.** Every Inertia page uses `resources/js/layouts/GameLayout.vue`, either directly or through a layout that wraps it (`AuthLayout`, `settings/Layout`). `app.ts` makes GameLayout the default, so a new page gets it without extra work. The builder (`armies/Builder`) and `Welcome` draw their own game chrome.
- **Styling.** Game chrome lives in `resources/css/builder.css`, scoped under the `.sc` root class. Reuse its building blocks before writing new CSS: `topbar`, `menu-btn`, `dialog` + `dialog-title` (framed panels), `menu-item` (stacked menu buttons), `sec-h` (section headings), `card`, `cmd` (command card buttons), `hint`, `toast`.
- **Palette.** Use the game variables, never fixed greys: `--sc-accent`, `--sc-accent2`, `--glow`, `--panel`, `--panel2`, `--edge`, `--edge-hi`, `--text`, `--sc-muted`, plus `--mineral`, `--gas`, `--warn`, `--bad` and the slot colours (`--core`, `--elite`, `--support`, `--air`, `--hero`). Race themes switch through `data-race` on the `.sc` root: blue Terran, purple Zerg, gold Protoss.
- **Type.** Orbitron (`--head`) for titles and numbers, Rajdhani (`--font`) for everything else. Titles are uppercase with wide letter spacing.
- **Shapes.** Chamfered corners via `clip-path`, thin bright borders, inner glow on hover and selection. No rounded corners and no light backgrounds.
- **shadcn-vue components** (buttons, inputs, dialogs) are re-themed inside the shell by the token mapping at the end of `builder.css`. Use them for forms; don't restyle them per page.
- **Keyboard.** The game is played from the keyboard: give new screens hotkeys where it makes sense, shown as yellow key badges (`.k`, `.hk`), and let Esc close or go back. The command card grid works by key position (`event.code`, `GRID_CODES`), so it keeps its shape on QWERTZ and AZERTY; show its letters through `useKeyboardLayout()`, never hard-coded. Mnemonic menu keys (A for Saved armies, P for Print) stay on `event.key`.
- **Card art.** The cards' artwork belongs to Blizzard and Archon. Use the generic glyphs in `GameIcon.vue` and abbreviations; don't add card art to the repository.
- **Print exception.** The printable army sheet (`armies/Print`) keeps the game shell on screen, but the sheet itself is white paper with dark ink, so a printout doesn't use a cartridge of ink. It still uses Orbitron/Rajdhani, chamfered stat boxes and the race colour (`--ink-accent`). Anything meant for paper follows this pattern.

## Rules and data

- Card data: `database/data/*.json`, loaded by `CardCatalogSeeder`. Edit the JSON, then run `php artisan db:seed --class=CardCatalogSeeder`.
- Stat cards: `database/data/unit_profiles.json` holds stats, weapons and abilities per phase for every unit (`units`), the weapons and abilities each upgrade adds (keyed by upgrade name, so renaming an upgrade in `units.json` means renaming it here too), token cards (`tokens`) and which unit, faction or tactical card brings each token (`links`). The data was extracted from the Archon card sheet PDFs; the merge of chosen upgrades into a unit's card is in `resources/js/lib/armySheet.ts`.
- Preset armies: `database/data/preset_armies.json` holds the rulebook's example armies (p. 108-113). Units are named by slug, model count and upgrade names, never by id; `resources/js/lib/presets.ts` resolves them. `PresetArmiesTest` and `presets.test.ts` check that every name still matches the catalog, so renaming a unit or upgrade means updating the presets too.
- Army building rules exist twice and must stay in step, with the same messages: `app/Support/Army/ArmyValidator.php` (decides on save) and `resources/js/lib/armyRules.ts` (live feedback).
- Cached values must be plain arrays: Laravel 13 refuses to unserialize objects from the cache (see `CardCatalog::plain()`).
