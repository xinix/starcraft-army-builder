# StarCraft TMG Army Builder

An army builder for _StarCraft: Tabletop Miniature Game_ by Archon, styled after the StarCraft II interface.

Built on the official Laravel Vue starter kit: Laravel 13, Inertia 3, Vue 3.5, TypeScript, Tailwind 4, Fortify for accounts.

## Run it locally with Herd

```bash
cd ~/workspace/starcraft/army-builder
composer run setup     # composer install, .env, app key, SQLite database, migrations, card data, npm install, build
herd link army-builder # serves the app at http://army-builder.test
composer run dev       # Vite dev server with hot reload (plus queue and logs)
```

Open http://army-builder.test. The builder lives at `/builder` and works without an account; saving needs one.

`composer install` asks which starter kit features to keep (registration, two-factor, passkeys and so on). The defaults are fine.

New accounts must verify their email address before they can save. Locally, mail goes to `storage/logs/laravel.log`, where you'll find the verification link. To skip that, run `php artisan db:seed` and log in as `test@example.com` with password `password`.

## How it fits together

| Part                                 | Where                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------ |
| Card data (source of truth)          | `database/data/*.json`, loaded by `CardCatalogSeeder`                          |
| Army building rules, server          | `app/Support/Army/ArmyValidator.php`                                           |
| Army building rules, browser         | `resources/js/lib/armyRules.ts` (same rules, same messages)                    |
| Builder state, hotkeys, command card | `resources/js/composables/useArmyBuilder.ts`                                   |
| Builder screens                      | `resources/js/pages/armies/Builder.vue`, `resources/js/components/builder/`    |
| SC2 styling and race themes          | `resources/css/builder.css` (scoped under `.sc`)                               |
| Saving                               | `ArmyListController`, `SaveArmyListRequest`, `App\Actions\Armies\SaveArmyList` |

When a card changes, edit the JSON and run `php artisan db:seed --class=CardCatalogSeeder`. The seeder updates records in place, keyed on slug, and clears the cached catalog.

### Data sources

- Minerals, gas, compositions and upgrades: Archon Cost Table, 24.11.2026.
- Army slots, faction tags, Unique flags, mission and deployment cards: Archon P2P card sheets (Terran W1–W4, Zerg W1–W4, Protoss W1–W4).
- Card images in `public/cards`: cut from the same P2P card sheets with `python3 scripts/extract-card-art.py` (needs `pdftoppm`, Pillow and numpy; the PDFs go in `../archon`). The cards are © Archon and Blizzard Entertainment and are shown with Archon's permission; they are not covered by this project's licence.

## Design

Every page, including future ones, has the stylized StarCraft II interface look. Pages get it by default through `resources/js/layouts/GameLayout.vue`. The full design rules are in [CLAUDE.md](CLAUDE.md).

## Rules the builder enforces

- One faction card. Every tag on a unit or tactical card must also be on the faction card.
- Skirmish: 1000 minerals, 100 gas. Standard: 2000 minerals, 200 gas.
- Tactical cards cost gas and add army slots. Unique cards can be taken once.
- Zerg Swarm, Kerrigan's Swarm and Zagara's Swarm take exactly one Creep card. Stukov's Forces takes exactly one Virus card.
- Stukov's Forces may also take Terran units with both the Ground and Mechanical combat tags (Ashes of the UED: Goliath, Siege Tank). They gain the Infested combat tag on the printed sheet.
- A unit fills slots of its type equal to the supply value of the chosen composition. Units and upgrades cost minerals.
- Two different Mission cards and two different Deployment cards. Deployments must match the scale.

## Keyboard

| Key                                     | Action                                |
| --------------------------------------- | ------------------------------------- |
| `Q W E R T` / `A S D F G` / `Z X C V B` | Command card grid                     |
| `F1`–`F4`                               | Faction, Buildings, Recruit, Scenario |
| `Tab` / `Shift+Tab`                     | Cycle the selected card               |
| `Delete`                                | Remove the selected card              |
| `Esc`                                   | Deselect, or go back a step           |

## Play mode

Choose **Play this army** in the builder's menu to track a game at the table: units, abilities, supply, mission markers and victory points. The page saves itself for offline use, so try it with a production build (`npm run build`) on `localhost` or HTTPS; the Vite dev server has no built files to save. Details are in `CLAUDE.md`.

## Checks

```bash
composer test          # Pint, PHPStan, PHPUnit
npm run test           # rules unit tests (Vitest via Vite+)
npm run check          # format and lint
npm run types:check    # vue-tsc
```
