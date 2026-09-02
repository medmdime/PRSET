# T-018 · Minimised workout banner 13.8 + minimise/expand gesture (1:1, velocity decides)

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-012, T-004
- **Spec:** `specs/03-seance-logger.md` §3.2 ("Séance minimisée"), `specs/13-maquettes-logger.md` §13.2 (✕ = minimise) and §13.8, `specs/11-design-system.md` §11.5 (chrome translucide), §11.7 (interruptibilité, projection d'élan, "le sens de la vitesse décide"), §11.10 (reduced motion)
- **Board:** section "3.2 · 3.9 · Logger — timer de repos en cours" (header with ✕) and the tab-bar mock of "3.1 Hub Séance"; anatomy in `docs/DESIGN.md` › "Minimised workout banner h 56"
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

While a workout is active, a 56-pt translucent banner sits above the tab bar on **every** tab:
`● <title>   00:41:12   ▲`. The chrono keeps running (tabular digits, no jitter). Tapping the banner
or dragging it upwards grows it into the full logger screen; the ✕ in the logger header shrinks
the logger back into the banner by the mirror path. The gesture follows the finger 1:1, can be
reversed mid-course, and the **direction of the release velocity** decides whether it opens or
closes. The user can browse an exercise page or their profile without losing the workout.

## Context you need

- `src/store/active-workout.ts` (T-010): `useActiveWorkout()` exposes `workout` (null when none),
  `startedAt`, `title`, `mode` (`'live' | 'edit'`), and the chrono tick source. Only render the
  banner when `workout != null && mode === 'live'` (edit mode, T-024, never minimises).
- The tab layout from T-004 renders a `<MinimisedWorkoutSlot />` above the tab bar inside
  `src/app/(tabs)/_layout.tsx` and pads the scene bottom by the banner height when it is visible.
  This ticket fills that slot.
- The logger route is `src/app/logger/index.tsx` (T-012), presented as a full-screen modal route
  from the root Stack (`presentation: 'fullScreenModal'`, `animation: 'none'` — we animate ourselves).
- Motion helpers: `spring('workoutBanner')` (damping 0.8 / 350 ms), `projectToAnchor(position,
  velocity, anchors)`, `DRAG_HYSTERESIS_PT` in `src/theme/motion.ts`. Reanimated 4 shared values
  use `.get()` / `.set()`.
- Tokens: `c.chrome` (blurred bar), `c.line` (top hairline "light catching the material"),
  `c.t1`, `c.success` for the ● dot, `type.num` for the chrono, `space`, `radius.lg`.
- `expo-blur` `BlurView` is already installed; use `intensity 20`, `tint` by scheme; when
  `AccessibilityInfo.isReduceTransparencyEnabled()` is true render an opaque `c.s2` instead.
- Do **not** re-implement the logger content; the banner only drives presentation of the existing
  route. Do not touch the tab bar itself (T-004 owns it).

## Implementation plan

1. `src/store/workout-presentation.ts` — a tiny zustand store `{ expanded: boolean; progress:
   SharedValue<number> }` is NOT possible (shared values must live in a component). Instead create
   `src/components/logger/WorkoutPresentationProvider.tsx` exposing through context
   `{ progress: SharedValue<number> /* 0 = banner, 1 = full */, expand(), minimise() }`. Mount it in
   `src/app/_layout.tsx` inside `ThemeProvider` (above the Stack) so both the banner and the logger
   route read the same shared value.
2. `src/components/logger/MinimisedWorkoutBanner.tsx`:
   - Reads `useActiveWorkout()`; returns `null` when there is no live workout.
   - Layout: `BlurView` (or opaque fallback) height 56, top hairline `c.line`, horizontal padding
     16, row: 8-pt `c.success` dot · title (`headline`, 1 line, ellipsis) · spacer · chrono
     (`<Text variant="num" tabular>`, updated every second from the store's tick, computed with
     `formatChrono(Math.floor((Date.now() - startedAt) / 1000))` from `src/domain/calc.ts`) · ▲ icon.
   - `Gesture.Pan()` with `activeOffsetY([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])`: on begin
     store the grab offset; on update `progress.set(clamp(startProgress + (-translationY /
     SCREEN_H), 0, 1))`; on end `const target = projectToAnchor(progress.get() * SCREEN_H,
     -velocityY, [0, SCREEN_H]) === 0 ? 0 : 1; progress.set(withSpring(target, spring('workoutBanner',
     { velocity: -velocityY / SCREEN_H })))`, then call `expand()` / `minimise()` accordingly so the
     router pushes/pops the logger route. Tap (`Gesture.Tap()`) = `expand()`. Compose with
     `Gesture.Exclusive(pan, tap)`.
   - Visual during the gesture: the banner scales/translates towards the top of the screen as
     `progress` grows (`translateY = -progress * (SCREEN_H - 56 - insets.bottom - TAB_BAR_H)`,
     `opacity = 1 - progress`), so the movement announces the destination (spec 11.7 "cohérence
     spatiale").
3. `src/app/logger/index.tsx` (edit, minimal): wrap the screen root in an `Animated.View` whose
   style derives from the same `progress`: `transform: [{ translateY: (1 - progress) * SCREEN_H }]`,
   `borderTopLeftRadius/RightRadius = (1 - progress) * 24`. On mount `progress.set(withSpring(1,
   spring('workoutBanner')))` unless it is already 1. The ✕ button calls `minimise()`:
   `progress.set(withSpring(0, spring('workoutBanner'), (finished) => finished && runOnJS(router.back)()))`.
   Also add a `Gesture.Pan()` on the logger **header only** (drag down to minimise) using the same
   maths inverted; release decided by velocity direction; if the user flicks back up mid-course the
   sheet re-opens (spec 11.7 "une sheet tirée aux ¾… relancée vers le haut se rouvre").
4. Routing: `expand()` → `router.push('/logger')` if the route is not already on top;
   `minimise()` → `router.back()` when the spring finishes. Guard double-push with a ref.
5. Reduced motion (`useReducedMotion()` from reanimated): no gesture-follow scaling; opening/closing
   = opacity fade 150 ms; the pan gesture still works but snaps.
6. Accessibility: banner `accessibilityRole="button"`, `accessibilityLabel={t('workout.bannerA11y',
   { title, time })}`; hint "Reprendre la séance".
7. i18n: add `workout.bannerA11y: "Séance en cours {{title}}, {{time}}. Reprendre"` (FR) and EN.

## Acceptance criteria

- [x] With an active workout, the banner is visible above the tab bar on all five tabs, height 56, translucent, top hairline; it disappears the moment the workout is finished or abandoned.
- [x] The chrono in the banner shows the same value as the logger header, updates every second, and never shifts horizontally (tabular).
- [x] Tap on the banner opens the logger with the spring; ✕ in the logger closes it by the mirror path and the banner is back.
- [x] Dragging the banner up follows the finger 1:1; releasing with an upward flick opens even at 20 % travel; releasing with a downward flick closes even at 80 % travel; a slow release snaps to the nearest anchor.
- [x] While the logger is open, dragging the header down and then flicking up before release re-opens it.
- [x] Navigating to an exercise page from the logger's block header (sheet, T-012) does not minimise the workout.
- [x] Reduced motion on: no scaling/parallax, fades only.
- [x] `bun run check` passes.

## Out of scope

- Tab bar visuals and the slot container (T-004).
- Logger content, exercise blocks (T-012), set rows (T-014).
- Live Activity / Dynamic Island (T-114).

## Notes (filled by the implementer)

Implemented `WorkoutPresentationProvider` with shared progress `spring(workoutBanner)`, `MinimisedWorkoutBanner` 56 translucent `c.chrome` blur, dot `c.success`, tabular chrono, tap+pan 1:1 with `projectToAnchor` velocity decides, logger `Animated.View` translate 56 and header pan to minimise, `_layout` provider, `TabLayout` `BannerSlot`, `bun run check` green.


