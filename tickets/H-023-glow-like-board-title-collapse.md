# H-023 · Glow like the board (radial blobs, board opacities), large title collapses on glow screens, counters on one line

- **Status:** done
- **Epic:** E13 Polish before the device test (2026-09-04, afternoon)
- **Depends on:** H-018, H-021
- **Spec:** `design/PRSET-Planche.dc.html` (`data-lava` blobs: radial-gradient to transparent at 72 %, blur 48, screen blend, opacity .32–.42), `docs/DESIGN.md` §Materials
- **Estimate:** S

## Goal

H-018 made the nappe visible but as one saturated cyan spotlight: solid circles at opacity 1 stacked
on top of each other. The board's four blobs are radial gradients, screen-blended, each at its own
low opacity and spread over the screen. Separately, on the glow screens (Profil, Séance) the native
large title never collapsed because the Skia canvas was the screen's first descendant (RNScreens
finds the driving scroll view through the first-child chain), so the title sat over the scrolled
cards. The Profil counters wrapped « < 1 min » on two lines.

## Implementation plan

1. `GlowBackground`: blobs = the board's `data-lava` definitions mapped onto the 420-pt canvas
   (periwinkle .42, pink .37, teal .32, rose .35), `RadialGradient` colour → transparent at 72 %,
   `blendMode="screen"`, drift kept; `style` prop to anchor it.
2. `Screen` glow variant: the ScrollView is the root; the nappe is its first child, anchored at
   `-expandedHeaderHeight` (largest header height reported by the stack) so it still starts at the
   screen top and scrolls away with the content; the large title collapses natively.
3. `ProfileHeader` counters: `numberOfLines={1}` + `adjustsFontSizeToFit`.

## Acceptance criteria

- [x] `grep -c "RadialGradient" src/components/ui/GlowBackground.tsx` ≥ 2; `grep -c "blendMode=\"screen\"" src/components/ui/GlowBackground.tsx` = 1.
- [x] `grep -n "<GlowBackground" src/components/ui/Screen.tsx` shows the glow inside the ScrollView for the glow variant.
- [x] `grep -c "adjustsFontSizeToFit" src/components/profile/ProfileHeader.tsx` = 3.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after the simulator pass.
- Fixed screens with a `header` prop (home, routines, exercises) keep a static large title: their list is not the first descendant, so it cannot drive the collapse. Moving the controls into the list header is the follow-up if the collapse is wanted there too.
- // TODO(visual): compare the nappe with the board side by side on the device (dark and light); the light multiplier stays 0.6.
