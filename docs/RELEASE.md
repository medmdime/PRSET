# PRSET — Release process (T-115)

How to build, submit, version and operate the 1.0 release. Source of truth for
anything store-facing; `docs/STORE-LISTING.md` holds the listings,
`docs/HAPPY-PATH.md` the manual checklist, `site/` the public pages.

## 1. Profiles (`eas.json`)

| Profile | Usage | Distribution | Channel | `APP_ENV` |
|---|---|---|---|---|
| `development` | Dev client on device/simulator | internal | — | `development` |
| `preview` | Internal QA builds (TestFlight internal / APK) | internal | `preview` | `preview` |
| `production` | Store builds, auto-incremented | store | `production` | `production` |

First run once per machine (links the project, needs an Expo account):

```bash
eas init        # creates the EAS project id (do NOT hand-edit it afterwards)
eas build:configure   # validates eas.json against the installed CLI version
```

## 2. Secrets — EAS env, never committed

`.env` is gitignored. Every id below is created as an EAS secret / env var; the
names match exactly what the code reads:

```bash
# Build-time (read by app.config.ts / prebuild — secret, not EXPO_PUBLIC_)
eas env:create --scope project --name STRAVA_CLIENT_SECRET --value '…'
eas env:create --scope project --name GOOGLE_IOS_URL_SCHEME --value 'com.googleusercontent.apps.…'

# Public ids (EXPO_PUBLIC_* are inlined in the bundle at build time)
eas env:create --scope project --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value '….apps.googleusercontent.com'
eas env:create --scope project --name EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID --value '….apps.googleusercontent.com'
eas env:create --scope project --name EXPO_PUBLIC_STRAVA_CLIENT_ID --value '…'
eas env:create --scope project --name EXPO_PUBLIC_REVENUECAT_IOS_KEY --value 'appl_…'
eas env:create --scope project --name EXPO_PUBLIC_REVENUECAT_ANDROID_KEY --value 'goog_…'
eas env:create --scope project --name EXPO_PUBLIC_BMC_URL --value 'https://www.buymeacoffee.com/…'
```

Local dev uses `.env` with the same names (see `app.config.ts` header comment).
RevenueCat anonymous ids only — never `logIn`/`logOut` (STACK §0).

## 3. Build & submit

```bash
eas build -p ios --profile preview       # internal QA
eas build -p android --profile preview   # internal QA
eas build -p ios --profile production    # store
eas build -p android --profile production
eas submit -p ios --profile production
eas submit -p android --profile production
```

`production` auto-increments the build number. `ios/` and `android/` stay
gitignored (Continuous Native Generation): never commit them; regenerate with
`bunx expo prebuild --clean` when native config changes.

## 4. Versioning

`app.config.ts` `version` is the store version. Rule: `0.1.0` → `1.0.0` only when
`docs/HAPPY-PATH.md` is fully green on a real iPhone and a real Android phone
(T-115 step 7). Until then every store/API-facing screen still says 0.x.

## 5. RevenueCat products (T-091)

One offering `support`, three one-time consumables — no subscription, nothing unlocked:

| Tier | Product id | Fallback price |
|---|---|---|
| small | `prset_support_small` | 4,99 € |
| medium | `prset_support_medium` | 9,99 € |
| large | `prset_support_large` | 19,99 € |

Create the products in App Store Connect / Play Console, attach them to the
`support` offering in RevenueCat with package identifiers `small` / `medium` /
`large` (see `src/monetisation/support/purchases.ts`).

## 6. Strava quota request checklist (spec 16 §16.5–16.7)

File the increase request in the Strava Developer Program as soon as a demo works —
review delay is the critical path, not code. The dossier must contain:

- [ ] Screenshot of the official « Connect with Strava » button, used as-is (never redrawn).
- [ ] Screenshots of every surface showing « Powered by Strava ».
- [ ] Confirmation that private sessions are never pushed and history is never backfilled (§16.6).
- [ ] Re-read of the API Agreement (updated 1 Jun 2026) before submitting.

## 7. Doctor fixes baked into this repo (T-115)

`bunx expo-doctor` is clean (21/21). Two entries in `package.json` keep it that way —
the reasons live here because JSON allows no comments:

- `overrides: { "@expo/fingerprint": "0.20.12" }` — `react-native-health` pulls the
  ancient `@expo/config-plugins@7` line which nested `fingerprint@0.6.1` and tripped
  the duplicate-native-module check. That nested copy is only touched for the
  `fingerprintExperimental` Updates runtime policy, which PRSET does not use, so
  aligning it with the SDK 57 copy is behaviour-neutral.
- `expo.doctor.reactNativeDirectoryCheck.exclude: ["react-native-health"]` —
  the directory has no New-Architecture test metadata for that package (T-113,
  kept deliberately per `docs/STACK.md`); excluded from that one informational
  check per expo-doctor's own advice.

## 8. Follow-ups after this ticket (out of scope for T-115)

- Real store submission + review answers (incl. Apple guideline 3.1.1/3.2.2 call on
  the external BMC link — see `src/monetisation/support/policy.ts`).
- Real App Store / Google Play badges in `site/index.html` (placeholders today).
- Universal-link association: `assetlinks.json` + `apple-app-site-association` on
  `prset.app` once the domain is live, then wire T-112 `https://prset.app/…` links
  (today `site/strava.html` hands off via the `prset://` scheme).
- `site/CNAME` assumes `prset.app`; update DNS + this file if the domain changes.
