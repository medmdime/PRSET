# Exercise illustrations — attribution

The drawings in this folder are **not** covered by PRSET's GPL-3.0 licence. They are
licensed under the **Creative Commons Attribution-ShareAlike 4.0 International** licence
(CC BY-SA 4.0): https://creativecommons.org/licenses/by-sa/4.0/ — legal code:
https://creativecommons.org/licenses/by-sa/4.0/legalcode

## Credit

- **Workout Guide** by Bryl Lim (https://bryllim.com) — https://github.com/bryllim/workout-guide
  Copyright (c) 2026 Bryl Lim, except where an upstream source is identified below.
  Imported from commit `aac599224bb9780305239607ef98540b7e0ce389` (`packages/workout-guide/assets`).
- **Everkinetic** — https://github.com/everkinetic/data — CC BY-SA 4.0.
  The original pose artwork Workout Guide builds on. Per Workout Guide's ATTRIBUTION.md,
  seventy-six first-pose frames are vector-traced adaptations of rasterized Everkinetic
  SVGs (placed on a transparent 512 × 512 canvas, recoloured for monochrome display and
  vector-traced by Bryl Lim); the ones bundled here are listed at the end of this file.

## Changes made by PRSET

These files are adaptations of the Workout Guide SVG frames. For each exercise PRSET:

- kept only the exercises its catalogue maps (175 of 302), renamed `frame-N.svg` to `N.svg`;
- cropped the three frames of an exercise to one common square around the figure;
- rounded the path coordinates to whole units and rewrote the path data in relative form
  (smaller files, same drawing);
- recolours the drawings at display time (they are tinted with the app's text colour).

No other change was made to the artwork. The adapted files stay under CC BY-SA 4.0; the
build step that produces them is `scripts/build-media-map.ts`.

## No endorsement

Bryl Lim and Everkinetic do not endorse PRSET or its use of these drawings.

## Frames adapted from Everkinetic (70)

| File | Everkinetic source |
|---|---|
| `ab-wheel/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0285-tension.svg |
| `back-extension/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0103-tension.svg |
| `barbell-row/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0026-tension.svg |
| `bench-dip/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0162-tension.svg |
| `bench-press/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0042-tension.svg |
| `bicep-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0224-tension.svg |
| `bicycle-crunch/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0284-tension.svg |
| `cable-crunch/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0288-tension.svg |
| `cable-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0212-tension.svg |
| `cable-fly/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0048-tension.svg |
| `cable-front-raise/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0008-tension.svg |
| `cable-kickback/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0112-tension.svg |
| `chest-dip/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0054-tension.svg |
| `chin-up/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0090-tension.svg |
| `close-grip-bench-press/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0049-tension.svg |
| `close-grip-lat-pulldown/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0096-tension.svg |
| `concentration-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0220-tension.svg |
| `crunch/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0291-tension.svg |
| `deadlift/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0099-tension.svg |
| `decline-bench-press/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0051-tension.svg |
| `decline-dumbbell-press/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0052-tension.svg |
| `drag-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0222-tension.svg |
| `dumbbell-bench-press/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0055-tension.svg |
| `dumbbell-fly/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0056-tension.svg |
| `dumbbell-overhead-tricep-extension/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0194-tension.svg |
| `dumbbell-shrug/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0005-tension.svg |
| `dumbbell-skull-crusher/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0181-tension.svg |
| `ez-bar-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0226-tension.svg |
| `front-raise/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0033-tension.svg |
| `front-squat/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0138-tension.svg |
| `glute-bridge/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0109-tension.svg |
| `good-morning/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0101-tension.svg |
| `hack-squat/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0123-tension.svg |
| `hammer-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0227-tension.svg |
| `incline-bench-press/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0043-tension.svg |
| `incline-dumbbell-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0214-tension.svg |
| `incline-dumbbell-press/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0061-tension.svg |
| `inverted-row/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0086-tension.svg |
| `lat-pulldown/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0093-tension.svg |
| `lateral-raise/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0018-tension.svg |
| `leg-extension/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0142-tension.svg |
| `leg-press/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0127-tension.svg |
| `leg-press-calf-raise/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0273-tension.svg |
| `lying-leg-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0117-tension.svg |
| `machine-chest-press/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0066-tension.svg |
| `neutral-grip-pull-up/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0090-tension.svg |
| `preacher-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0236-tension.svg |
| `pull-up/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0087-tension.svg |
| `push-up/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0077-tension.svg |
| `reverse-crunch/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0287-tension.svg |
| `reverse-lunge/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0129-tension.svg |
| `romanian-deadlift/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0118-tension.svg |
| `rope-hammer-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0216-tension.svg |
| `rope-tricep-pushdown/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0206-tension.svg |
| `seated-calf-raise/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0279-tension.svg |
| `seated-leg-curl/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0119-tension.svg |
| `seated-row/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0025-tension.svg |
| `side-plank/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0113-tension.svg |
| `skull-crusher/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0183-tension.svg |
| `smith-machine-bench-press/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0078-tension.svg |
| `smith-machine-squat/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0124-tension.svg |
| `squat/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0122-tension.svg |
| `standing-calf-raise/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0282-tension.svg |
| `step-up/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0137-tension.svg |
| `straight-arm-pulldown/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0092-tension.svg |
| `t-bar-row/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0029-tension.svg |
| `tricep-kickback/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0204-tension.svg |
| `tricep-pushdown/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0205-tension.svg |
| `upright-row/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0014-tension.svg |
| `walking-lunge/1.svg` | https://github.com/everkinetic/data/blob/main/dist/svg/0121-tension.svg |
