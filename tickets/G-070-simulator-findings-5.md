# G-070 · Simulator findings, round 5 (settings sub-pages: back on the left, segmented rows overflow, long titles)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-050, G-047, G-051
- **Spec:** `docs/screens/08-settings.md` §common anatomy, `docs/DESIGN.md` board table
- **Estimate:** S

## Goal

Defects the tester saw on the settings sub-pages. Every numbered item is independent; do them all. Only touch the files listed in Context.

## Context you need

`src/app/settings/*.tsx`, `src/components/settings/{SettingsBack,SegmentedRow,Section,Row}.tsx`, `src/components/ui/{Screen,SegmentedControl}.tsx`, i18n `settings.pages.backup.title`.

## Implementation plan

1. **Back on the right.** The settings index shows the chevron on the left (correct) but every sub-page (Séance, Données, Apparence, Notifications, Sauvegarde, …) still renders it on the right through `SettingsBack` in the `accessory` slot. All settings sub-pages use `Screen back` (left, before the title) and no right-hand back; delete `SettingsBack` once unused (keep its `canGoBack` fallback inside `Screen`).
2. **Segmented rows overflow.** "Incrément par défaut (lb) 1 · 1,25 · 2,5 · 5", "Poids de barre par défaut (lb) 20 · 15 · 10 · Autre" and "Thème Sombre · Clair · Système" are clipped on the right because the control is forced to 120 pt on the same line as the label. `SegmentedRow`: when the control has more than 2 options or the label is long, render the control full-width on a second line under the label (row min-height 56 + control 36 + 8 gap); keep the inline 120-pt variant for 2 short options only. Nothing may clip.
3. **Long page title.** "Sauvegarde Google Drive" wraps under the 34-pt screen title next to the back control: use the shorter `settings.pages.backup.title` = "Sauvegarde" (FR) / "Backup" (EN) for the screen title (keep the long label on the index row), and let `Screen` titles shrink to 2 lines gracefully (`numberOfLines={2}`, `adjustsFontSizeToFit` off).

## Acceptance criteria

- [x] `grep -rn "SettingsBack" src/app/settings` → 0; `grep -rn "back" src/app/settings/*.tsx | grep -c "Screen"` ≥ 12.
- [x] `grep -n "flexDirection: 'column'\|stacked\|fullWidth" src/components/settings/SegmentedRow.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

All three items done: 9 sub-pages now use `Screen back={goBack}` (left, `/settings` fallback) and `SettingsBack.tsx` is deleted; `SegmentedRow` stacks the control full-width (36 pt + 8 gap) when options > 2 or label > 20 chars, keeping the inline 120-pt variant for 2 short options; backup screen title uses new `settings.pages.backup.title` ("Sauvegarde"/"Backup", index row keeps the long label) and `Screen` titles allow 2 lines.
// TODO(visual): human eye should confirm no clipping on the stacked segmented rows and the backup title on a 390-pt simulator.
