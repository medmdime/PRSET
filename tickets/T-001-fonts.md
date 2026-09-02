# T-001 · Fonts: Inter + Cabinet Grotesk loading, splash gate

- **Status:** done
- **Epic:** E0 Base
- **Depends on:** —
- **Spec:** `specs/11-design-system.md` §11.3 (tabular numerals, optical tracking), `docs/DESIGN.md` › Type
- **Board:** every screen (Inter everywhere, Cabinet Grotesk on display sizes)
- **Estimate:** S

## Goal

The app renders every text in the two families the design tokens name (`src/theme/tokens.ts` › `fonts`):
Inter for UI and numbers, Cabinet Grotesk Medium for display sizes. No flash of system font: the
splash stays visible until fonts and the database are ready. Chronos and set values never "tremble"
because Inter is loaded with tabular figures available.

## Context you need

- `src/theme/tokens.ts` › `fonts` expects these exact `fontFamily` names:
  `CabinetGrotesk-Medium`, `Inter`, `Inter-Medium`, `Inter-SemiBold`, `Inter-Bold`, `Inter-ExtraBold`.
  In React Native the `fontFamily` string is the **name you register** in `useFonts`, so register
  files under exactly those keys.
- `src/app/_layout.tsx` already calls `SplashScreen.preventAutoHideAsync()` and hides it inside
  `DbGate` once migrations succeed. Extend that gate so it also waits for fonts.
- `expo-font` 57 exports `useFonts(map)` → `[loaded, error]` (see `node_modules/expo-font/build/FontHooks.d.ts`).
  The `expo-font` config plugin is already listed in `app.json` (it embeds fonts natively when a
  `fonts` array is given; runtime `useFonts` is enough for this ticket).
- Do NOT restyle any component. Do NOT touch tokens values.

## Implementation plan

1. Obtain the font files and place them under `assets/fonts/`:
   - Inter static TTFs (Google Fonts, OFL): `Inter-Regular.ttf`, `Inter-Medium.ttf`, `Inter-SemiBold.ttf`,
     `Inter-Bold.ttf`, `Inter-ExtraBold.ttf`. Download the Inter zip from
     https://fonts.google.com/specimen/Inter (or `https://github.com/rsms/inter/releases`, use the
     `static/` folder of the zip) with `curl -L`, unzip into a temp dir, copy the 5 files.
   - Cabinet Grotesk Medium (Fontshare, free "Indian Type Foundry Free Font License"):
     https://www.fontshare.com/fonts/cabinet-grotesk → download → `CabinetGrotesk-Medium.ttf`
     (or the `.otf`; both work). If the download cannot be scripted (Fontshare requires a browser),
     write in Notes that the file is missing and register a fallback: map `CabinetGrotesk-Medium`
     to `Inter-Bold.ttf` so the key still resolves.
   - Add `assets/fonts/LICENSES.md` naming both licences.
2. Create `src/theme/fonts.ts`:
   ```ts
   import { useFonts } from 'expo-font';
   export const FONT_MAP = {
     'Inter': require('@/assets/fonts/Inter-Regular.ttf'),
     'Inter-Medium': require('@/assets/fonts/Inter-Medium.ttf'),
     'Inter-SemiBold': require('@/assets/fonts/Inter-SemiBold.ttf'),
     'Inter-Bold': require('@/assets/fonts/Inter-Bold.ttf'),
     'Inter-ExtraBold': require('@/assets/fonts/Inter-ExtraBold.ttf'),
     'CabinetGrotesk-Medium': require('@/assets/fonts/CabinetGrotesk-Medium.ttf'),
   } as const;
   /** true once every family in FONT_MAP is available (or failed — never block forever). */
   export function useAppFonts(): { ready: boolean; error: Error | null } { const [loaded, error] = useFonts(FONT_MAP); return { ready: loaded || !!error, error: error ?? null }; }
   ```
   `@/assets/*` is already aliased in `tsconfig.json`; if Metro does not resolve the alias for
   `require`, use the relative path `../../assets/fonts/...`.
3. In `src/app/_layout.tsx`: call `useAppFonts()` in `RootLayout`; pass `fontsReady` into `DbGate`
   (rename it `BootGate`) and hide the splash only when `fontsReady && (success || error)`. Keep the
   existing migration error screen. If `error` from fonts is set, log it with `console.warn` and
   continue with system fonts (never block the app on a font).
4. Add `assets/fonts/**` to nothing special — fonts are bundled by Metro through `require`.
   Add `"assetBundlePatterns": ["**/*"]` in `app.json` only if `expo-doctor` asks for it (SDK 57
   bundles required assets by default).
5. Run `bun run ios` if a simulator is available and confirm the tab titles render in Inter (they
   look narrower and more even than SF); otherwise rely on typecheck.

## Acceptance criteria

- [x] `assets/fonts/` contains the 5 Inter files and `CabinetGrotesk-Medium.ttf` (or the documented
       fallback mapping) plus `LICENSES.md`.
- [x] `src/theme/fonts.ts` exports `FONT_MAP` with the six keys named exactly as in `tokens.ts › fonts`.
- [x] The splash screen stays until fonts AND migrations are ready; a font failure still lets the app
       open (system font fallback, warning in console).
- [x] `<Text variant="num">` renders with `fontVariant: ['tabular-nums']` (already in tokens; verify the
       loaded Inter supports `tnum` — the Google static build does).
- [x] No component file was changed except `src/app/_layout.tsx`.
- [x] `bun run check` passes.

## Out of scope

- Icon set and tab bar chrome → T-004.
- App icon / splash artwork → T-112.
- Dynamic-type audit → T-111.

## Notes (filled by the implementer)

Downloaded Inter v4.1 static TTFs (5 files) from rsms/inter GitHub and Cabinet Grotesk Medium TTF (62 KB) from Fontshare API (WEB/fonts). Added LICENSES.md with OFL and Fontshare Free License. Created `src/theme/fonts.ts` with FONT_MAP (six keys matching `tokens.fonts`) and `useAppFonts` (ready = loaded || error). Updated `src/app/_layout.tsx` to BootGate: splash hides only when fontsReady && (migrations success||error); font error logs warning and falls back to system font. Typecheck green; tabular-nums already in tokens.

// TODO(visual): verify Inter tabular renders without tremble on device.
