# PRSET — Motion reference for the session

Measured on a 60 fps screen recording of Strong 6.5.0 (iPhone, 393 × 852 pt, light theme, 2026-10-04).
The recording itself is third-party footage and is **not** in the repository. PRSET copies the
**behaviour and timing** described here; colours, type, radii and icons stay on our tokens
(`src/theme/tokens.ts`, `docs/DESIGN.md`).

How the numbers were obtained: the top edge of a fixed element of the sheet was tracked on every frame
(`ffmpeg` raw pixel column → position per frame). Positions are in points, times in milliseconds.

## 1. Geometry

| Element | Strong (measured) | PRSET target |
|---|---|---|
| Tab bar | 83 pt including the home indicator | the app's own bar: 50 pt + the bottom safe area |
| Docked session bar (minimised) | 64 pt, full width, sits directly on the tab bar; grabber 36 × 5 centred at the top; title + elapsed time centred on two lines; hairline + soft shadow on its top edge | same anatomy, except that title and time are on the left, where the header shows them (the centre of the bar's lower edge belongs to the tab bar's disc); `c.bg` + `c.line`, `type` tokens |
| Full sheet | full width, top edge 1 pt under the safe-area top, top corners rounded (~10 pt), grabber visible | `radius.sheet`, top = `insets.top` |
| Backdrop behind the full sheet | page stays in place (no scale), dimmed with black ≈ 0.54 | `c.scrim` driven by progress |
| Header (full) | left: rest-timer button · centre: elapsed time once the title has scrolled away · right: green "finish" button | same slots |

## 2. The sheet (start, minimise, expand)

One value, `progress` (0 = docked bar, 1 = full, and a negative value — `hiddenProgress` — for a sheet that is below the
screen), drives everything.

| What | Strong (measured) | PRSET target |
|---|---|---|
| Sheet movement | pure vertical translation, 1:1 with the finger; no scale, no morph into a floating card | `translateY` only |
| Start a workout | the sheet leaves from the docked position and rises to rest in ≈ 380 ms (99 % at 350 ms, pixel-settled at 500 ms); **no overshoot** | `SESSION_SHEET_SPRING` (below); the sheet starts below the screen (`hiddenProgress`) and rises in one movement, to full — or to the dock when nothing opens it (a workout found at launch). The movement starts once the sheet is mounted and laid out, see §2.2 |
| Curve | critically damped: remaining distance 36 % at 100 ms, 9 % at 200 ms, 2 % at 300 ms | `withSpring`, damping ratio 1 |
| Expand from the bar (tap) | same curve; remaining distance shrinks ×0.63 every 33 ms in the tail | same spring |
| Tab bar | translates down by its own height while the sheet rises, gone after roughly the first third of the travel; returns the same way on minimise | see §2.1 |
| Backdrop | dim fades in with progress, out on minimise | opacity = progress × scrim alpha |
| Header content | finish button and timer button fade out towards the bar; the centred title + elapsed fade in | the docked bar is opaque and lies over the header: it fades out on progress (0 → 0.35) and the header shows through. The session content itself is never faded; the docked title sits at the header title's place, so it holds still |
| Where the drag starts | anywhere on the header; and on the list when it is scrolled to its top and the finger moves down | **the top zone only** (owner, 2026-10-05): the grabber and the session header, or the docked bar (`dragZoneHeight`, the pan's hit area). A drag that starts on the list never moves the sheet: the list scrolls like any list, with its own bounce, and the two gestures have no relation |
| Release | direction and speed of the finger decide, not the half-way point; the settle starts with the finger's velocity | `projectToAnchor` + spring with `velocity` |
| Interrupt | touching the sheet mid-flight takes it where it is | dragging its top zone mid-flight takes it where it is (the spring is cancelled when the drag is certain, not on touch-down: a tap must not stop the sheet half way) |
| Discard the workout | — | the sheet slides down to below the screen and fades on the way (`exitOpacity`), 340 ms from full, 240 ms from the dock, `EASE_EXIT`; the workout stays drawn in it and the store is emptied when it has left (`discard()` in `WorkoutPresentationProvider`) |

The spring (implemented in M-020, `SESSION_SHEET_SPRING` in `src/theme/tokens.ts`):

```ts
/** critically damped, natural frequency 21 rad/s — fitted to the measured curve */
export const SESSION_SHEET_SPRING = { mass: 1, stiffness: 441, damping: 42 } as const;
```

It is given physically on purpose. A critically damped spring leaves `(1 + ωt)·e^(−ωt)` of the distance after `t`;
with ω = 21 rad/s that is 38 % at 100 ms, 8 % at 200 ms and 1 % at 300 ms — the measured curve. A duration-based
preset (`{ dampingRatio: 1, duration: 380 }`) was tried first and came out about twice as fast: the animation library
turns a duration into a much stiffer spring. The release velocity of the finger is passed to the spring, so a flick
continues instead of restarting from rest. Reduce motion: a 200 ms plain movement, no spring — for the rise, the dock and
the exit alike.

All the rules of this section are pure functions in `src/domain/session-sheet.ts`, with tests.

### 2.1 Tab bar

The tab bar is the app's own view (`AppTabBar`, M-027), so it does what the reference does: it slides down out of the
screen as the sheet rises and is gone once the sheet has done a third of its way (`tabBarOffset`,
`TAB_BAR_GONE_AT`); it comes back the same way when the sheet docks. Its offset is a function of `progress` only,
applied as a transform on the UI thread.

Layers, back to front: the tab screens, the dim, the session sheet, the tab bar. The sheet is one tall view: docked,
only its top bar shows above the tab bar, the rest is behind the bar and below the screen. While a workout is in
progress the bar is opaque, so nothing of the sheet shows through it.

While the sheet is open the bar and the screens under the sheet are hidden from assistive technologies and cannot be
activated.

(With the platform's tab bar, M-011 to M-026, the bar could not be moved: the sheet was drawn above it through a clip
that opened downwards. That is gone.)

### 2.2 Nothing else happens during the movement

Measured on the simulator, frame by frame (2026-10-05). Three things used to break the movement, and the rules that
replace them:

- **The spring started before the sheet existed.** Starting a workout mounted the sheet and started the spring in the
  same tick; the first frame of the sheet was drawn more than half way up. Now the provider waits for the sheet's
  `onLayout`, then for the app to be idle (120 ms at most), and only then starts the spring.
- **React re-rendered half way.** Which half the sheet was in was React state, flipped at `progress` 0.5 — the fastest
  moment — and cost several frames. Now who receives touches changes on the UI thread (`contentTakesTouches`,
  `tabBarTakesTouches`, animated props), and React learns that the sheet is open or docked when it arrives
  (`arrivedAt`). The session content is memoised.
- **A long routine mounted while the sheet rose.** The list mounts the blocks that fill the screen; the rest follows
  when the sheet has arrived.

The content of the sheet is never faded as a whole (no group opacity over the list and its blurred header) except while
a discarded session leaves.

## 3. Inside the session

| Interaction | Strong (observed) | PRSET target | Ticket |
|---|---|---|---|
| Validate a set | the whole row takes a light success tint and the check button turns solid success, within one frame of touch-down; a medium-length rest timer starts if auto-start is on | fill + check driven by a shared value from the press-in handler; store write after | M-021 |
| Un-validate | tint and check return, same speed | reverse | M-021 |
| Add a set | new row appears under the last one, the "add a set" button and everything below slide down | enter + layout transition | M-021 |
| Delete a set | swipe left reveals a destructive background; past the threshold the row leaves and the gap closes | swipe → collapse → store removal → undo toast | M-021 |
| Set number tap | a small dark popover anchored to the row (set type / goal indicator) | native menu (already `MenuView`) | — |
| Exercise ⋯ / workout ⋯ | dark popover menu anchored to the button | native menu | — |
| Rest timer (inline mode) | a bar under the validated row that empties; header shows the countdown | one `withTiming` from `endsAt`, no per-second JS for the bar | M-023 |
| Keyboard | numeric pad rises from the bottom; the list keeps the focused row visible | keyboard translate and list inset share one value | M-023 |
| Finish | centred dialog (title, body, three stacked buttons: complete unfinished sets / cancel the workout / back) over a dimmed sheet | native alert or kit dialog, then the sheet leaves downwards | M-024 |
| Cancel the workout | destructive button at the very bottom of the list, under "add exercises" | same position (done in M-020: it used to sit where the tab bar is) | M-020 |

## 4. Modals outside the session

Strong draws its own centred cards (16 pt side margins, dimmed backdrop, tab bar still visible underneath).
PRSET keeps the **same usage** — a detail or an editor opens over the place you were, with ✕ on the left, the title
in the centre and one action on the right — but presents it with the platform's own sheet
(`presentation: 'formSheet'` / `'pageSheet'` on iOS, Material bottom sheet / modal on Android). See M-012.

| Strong card | Opens from | PRSET presentation |
|---|---|---|
| Exercise (About · History · Charts · Records) | exercise list, template preview "?", session exercise title | native sheet, large detent, segmented control |
| Template preview (exercise list + start button) | a template card | native sheet, full height (a short form sheet drew a blank list under a native header — M-012 Notes) |
| Workout detail (sets, 1RM column, edit) | a history card | native sheet, large |
| Settings (list, sub-pages pushed inside the card) | profile gear | native sheet with its own stack |
| Profile editor | profile header | native sheet |
| Calendar | history "calendar" action | native sheet |
| Measurements | profile ruler icon | native sheet |
| Small confirmations, new folder, export options | — | native alert / kit dialog |

## 5. Checklist (ticked by the tickets that implement them)

- [x] §2 sheet translation, spring, backdrop, header cross-fade (M-020)
- [x] §2 drag from the top zone only (the list scrolls freely), velocity release, interruptible (M-020, changed 2026-10-05)
- [x] §2 rise from below the screen, discard exit, no re-render during the movement (§2.2, 2026-10-05)
- [x] §2.1 tab bar hidden while full (M-020)
- [ ] §3 validate / un-validate (M-021)
- [ ] §3 add / delete set (M-021)
- [ ] §3 exercise add / remove / reorder (M-022)
- [ ] §3 rest timer, keyboard (M-023)
- [ ] §3 finish, cancel (M-024)
- [x] §4 native sheets for every card listed (M-012)
