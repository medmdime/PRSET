# PRSET

**Battre ses records, série après série.**

PRSET (PR + SET) is a free, open-source, local-first workout logger for iOS and Android. It is built
to compete with Hevy and Strong on the thing that matters in a gym: logging a set in under two
seconds, one-handed, offline, and then showing you real progression.

French first, English included. No account. No ads. No subscription. Your data stays on your phone.

## Why PRSET exists

- **Free, for everyone, forever.** Every feature is available to every user. Nothing is locked.
- **No ads, no tracking, no analytics.** Nothing leaves the phone unless you ask for it.
- **Your data is yours.** The app works entirely offline. If you want, sign in with Google once and
  PRSET keeps a backup in *your* Google Drive so you never lose a workout when you change phones.
  Export everything as CSV or JSON in one tap. Import your history from Hevy or Strong.
- **Open source (GPL-3.0).** Read it, fork it, improve it.
- **Funded like Yuka.** If PRSET helps you, you can support it once, at the level you choose:
  **5 €, 10 € or 20 €**, from the app or on [Buy Me a Coffee](https://buymeacoffee.com/prset).
  Supporting unlocks nothing. It just keeps the project alive.

## What it does

**Logging (the heart).** Empty workout or routine, previous performance pre-filled as placeholders,
one tap to validate a set, warm-up / failure / drop-set types, supersets, RPE, a custom numeric
keyboard with increments, a plate calculator that draws the loaded bar, a rest timer whose ring
"unloads" competition plates, live personal-record detection, a minimised banner so the workout
survives while you browse, and exact restore after a crash or reboot.

**Progression.** Estimated 1RM (Epley), volume, reps-by-weight record table, per-exercise charts,
dashboard (sessions per week versus your goal, duration, volume, reps, muscle split with an
anatomical silhouette, activity calendar, recent records, body weight with 7-day average), streaks.

**Routines & programs.** Folders, routine editor with target sets (fixed reps, ranges, duration,
distance), bundled program templates (Full Body, PPL, Upper/Lower, 5×5, dumbbells at home,
bodyweight, 30-minute cut), "update the routine with today's loads" after a session, routine sharing
as a file.

**Body.** 15 measurements with trends and goals, progress photos with a side-by-side comparator
(always private).

**Integrations.** Google Drive backup and sync, Strava publishing ("Powered by Strava"), Hevy and
Strong CSV import, Apple Health / Health Connect (planned).

## Status

Pre-alpha, September 2026. The foundation is in place and verified: data model and migrations,
pure domain logic with tests, design tokens, navigation shell, a catalogue of 279 exercises with
French names and instructions, 7 program templates, and a complete French/English dictionary. The
features are being built ticket by ticket. See [`tickets/INDEX.md`](tickets/INDEX.md) for progress.

## Tech stack (short version)

Expo SDK 57 · React Native 0.86 · TypeScript · expo-router · expo-sqlite + Drizzle ORM ·
zustand + MMKV · rn-primitives + StyleSheet fed by design tokens (React Native Reusables approach,
no Tailwind) · Reanimated 4 + Gesture Handler · Skia + Victory Native for charts · i18next ·
Google Sign-In + Drive REST · RevenueCat (anonymous, one-time support) · bun for install and tests.

There is **no backend**. The complete list with usage rules is [`docs/STACK.md`](docs/STACK.md).

## Repository map

| Path | What |
|---|---|
| `src/` | the app — routes, components, domain logic, database, catalogue, i18n, theme |
| `docs/` | [architecture](docs/ARCHITECTURE.md) · [stack](docs/STACK.md) · [conventions](docs/CONVENTIONS.md) · [design](docs/DESIGN.md) · [repositories](docs/REPOSITORIES.md) · [routes](docs/ROUTES.md) · [screen specs](docs/SCREENS.md) |
| `specs/` | the product specification (French, 17 files) — the "why" and the pixel-level "what" |
| `design/` | the design board (`PRSET-Planche.dc.html`, open it in a browser) and design-system sources |
| `tickets/` | the work queue: one Markdown file per unit of work, ordered in `INDEX.md` |
| `assets/exercises/` | the bundled exercise illustrations (CC BY-SA 4.0 — see [Credits](#exercise-illustrations)) |
| `scripts/` | catalogue build (exercises + illustrations), i18n merge |
| `CLAUDE.md` | instructions for an AI coding agent working through the tickets |

## Run it locally

Requirements: Node 22+, [bun](https://bun.sh), Xcode (iOS) or Android Studio. Native modules mean
**development builds**, not Expo Go.

```bash
git clone https://github.com/medmdime/PRSET.git && cd PRSET
bun install
cp .env.example .env        # every value is optional for local development
bun run catalog:build
bun run ios                 # or: bun run android
```

Quality gate, run before every commit:

```bash
bun run check               # typecheck + lint + tests
```

Other commands: `bun run db:generate` after editing `src/db/schema.ts`, `bun run catalog:build`
after editing `src/catalog/source/*.json`, `bun test src/domain` for the pure suites.
How the app is tested, layer by layer: [`docs/TESTING.md`](docs/TESTING.md).

## Contributing

Everything a contributor needs is written down: read [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md),
pick a ticket in [`tickets/INDEX.md`](tickets/INDEX.md), follow
[`docs/CONVENTIONS.md`](docs/CONVENTIONS.md), open a pull request titled `T-0xx: …`. Data
contributions (exercise names, aliases, instructions in `src/catalog/source/`) are as welcome as code.
Details in [`CONTRIBUTING.md`](CONTRIBUTING.md).

Product decisions that are settled and not open for debate: no backend, no analytics, no ads, no
subscription, no paywalled feature.

## Credits

### Exercise illustrations

The line drawings that illustrate the exercises (`assets/exercises/`) come from
**[Workout Guide](https://github.com/bryllim/workout-guide)** by
**[Bryl Lim](https://bryllim.com)**, which builds on the pose artwork of
**[Everkinetic](https://github.com/everkinetic/data)**. Both are licensed under the
[Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/).
Thank you both — an open, consistent set of exercise drawings is rare, and it is what lets PRSET
ship its pictures inside the app, offline, with no media server.

- **Changes.** The drawings were modified by PRSET: only the exercises the catalogue maps are
  kept, the three frames of each exercise are cropped to a common square around the figure, the
  path data is optimised (coordinates rounded, same drawing), and the app recolours them on screen
  (they are tinted with the theme's text colour). Nothing else was changed.
- **Licence of the drawings.** The illustrations, including PRSET's modified versions, stay under
  **CC BY-SA 4.0** — not under the GPL. If you reuse or adapt them, credit Bryl Lim / Workout Guide
  and Everkinetic, link to the licence, say what you changed, and share your version under the
  same licence. PRSET's **code** is GPL-3.0 (below).
- **Details.** [`assets/exercises/ATTRIBUTION.md`](assets/exercises/ATTRIBUTION.md) lists the
  upstream commit, the changes, and the Everkinetic source file of each derived frame. The same
  credit is shown in the app (Settings › About › Open-source licences, and under each illustrated
  exercise). Bryl Lim and Everkinetic do not endorse PRSET.

The mapping from the catalogue to the drawings is strict (same movement, same equipment); an
exercise without a fitting drawing shows the muscle silhouette instead. To improve it, edit
`src/catalog/source/media-overrides.json` and run `bun run catalog:build`.

### Other credits

- The translated exercise instructions (Spanish, Italian, Turkish, Russian, Chinese, Hindi, Polish,
  Korean) come from [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset) (MIT).
  Its exercise media are **not** used.
- The "Connect with Strava" button and "Powered by Strava" mark belong to Strava and are used
  under its brand guidelines.

## Licence

The code is GPL-3.0. See [`LICENSE`](LICENSE). The exercise illustrations in `assets/exercises/`
are CC BY-SA 4.0 — see [Credits](#exercise-illustrations).
