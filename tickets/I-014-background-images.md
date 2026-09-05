# I-014 · Background: two generated images (dark, light) with a slow drift instead of the Skia canvas

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** H-023
- **Spec:** `design/PRSET-Planche.dc.html` (`data-lava` blobs), `docs/DESIGN.md` §Materials
- **Estimate:** S

## Goal

On the phone the Skia nappe ends in a hard edge: colour, then black, no fade. The user wants two generated
background images (dark and light) with the fade baked in, shown with a slow, cheap animation, instead of a
live Skia canvas: less GPU work, one look on every device.

## Implementation plan

1. Generate `assets/backgrounds/glow-dark.jpg` and `glow-light.jpg` from the board's four blobs (radial
   gradients, board opacities, blur), fading to `#000000` / `#FFFFFF` at the bottom so the image dissolves into
   `c.bg` with no edge (orchestrator's script, kept in `scripts/backgrounds/`).
2. `GlowBackground` renders the image (`expo-image`, `contentFit="cover"`) with a slow Reanimated drift
   (scale 1 → 1.06, translate ±10 pt, 45 s loop, reduce motion → static) and no Skia; same `style` prop so `Screen`
   keeps anchoring it.

## Acceptance criteria

- [x] `ls assets/backgrounds/glow-dark.jpg assets/backgrounds/glow-light.jpg` both exist and each is < 250 KB.
- [x] `grep -c "@shopify/react-native-skia" src/components/ui/GlowBackground.tsx` = 0.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Rendered with macOS Quick Look (`qlmanage`) + `sips` from SVG radial gradients, no extra dependency; dark 48 KB, light 43 KB (786 × 1120). Light mode uses deeper tints because near-white gradients band in 8-bit.
- `GlowBackground` keeps its `style` prop, so `Screen`'s anchoring (H-023) is unchanged; host height = width × 1120/786 (560 pt on a 393-pt phone), fade fully reaches `c.bg` at the bottom edge.
- // TODO(visual): check on the phone that the bottom of the nappe is invisible against the page (dark and light).
