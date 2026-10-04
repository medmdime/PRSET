// PRSET Expo config (ticket T-080): replaces `app.json` (+ the old `app.config.js`
// extender) so build-time values can come from the environment.
//
// - The Google Sign-In plugin needs the real iOS URL scheme at prebuild:
//   `GOOGLE_IOS_URL_SCHEME` (derived from the iOS client id,
//   `com.googleusercontent.apps.XXXX`). Falls back to the placeholder so the
//   app still boots without env ids (the card then shows "Non configuré").
// - `STRAVA_CLIENT_SECRET` is the only confidential value: read here at build
//   time (locally from .env, on EAS from a secret env var) and embedded in the
//   binary as `Constants.expoConfig.extra.stravaClientSecret` (ARCHITECTURE §6).
//   Never commit .env; never log either value.

import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'PRSET',
  slug: 'prset',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'prset',
  userInterfaceStyle: 'automatic',
  // Shell blacks: always DARK.bg from src/theme/tokens.ts (kept literal here —
  // app.config.ts is evaluated by the Expo CLI, which cannot resolve a TS
  // import of the tokens module).
  backgroundColor: '#000000',
  ios: {
    bundleIdentifier: 'app.prset.mobile',
    // Signing team for device builds, read from the environment so it is never
    // committed and a fork can set its own (`APPLE_TEAM_ID` in `.env`). Left
    // undefined, simulator builds still work and Xcode asks for a team.
    appleTeamId: process.env.APPLE_TEAM_ID || undefined,
    supportsTablet: false,
    icon: './assets/images/icon.png',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      // T-114: declares Live Activity support. The ActivityKit widget
      // extension itself is not bundled in V1 (see
      // src/integrations/live-activity/ios.ts); the T-016 notification
      // remains the behaviour until it lands.
      NSSupportsLiveActivities: true,
      NSPhotoLibraryUsageDescription: 'Pour ajouter des photos à tes séances et tes photos de progression.',
      NSCameraUsageDescription: 'Pour prendre une photo de séance ou de progression.',
      // T-113: iOS HealthKit via the local `prset-healthkit` Expo module
      // (`modules/prset-healthkit/`) — no third-party dependency. These two
      // strings are required for the permission sheet (workouts + body mass).
      NSHealthShareUsageDescription: 'Pour lire ton poids depuis Santé quand PRSET est la source de vérité.',
      NSHealthUpdateUsageDescription: 'Pour écrire tes séances et ton poids dans Santé.',
      LSApplicationQueriesSchemes: ['strava', 'instagram-stories'],
    },
  },
    android: {
    package: 'app.prset.mobile',
    adaptiveIcon: {
      backgroundColor: '#000000',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    // T-113: Health Connect (spec 09 › Intégrations) — runtime permissions
    // requested via `requestPermission`; declared here so they merge into the
    // manifest (the library manifest declares none itself).
    permissions: [
      'android.permission.VIBRATE',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.health.READ_WEIGHT',
      'android.permission.health.WRITE_WEIGHT',
      'android.permission.health.READ_EXERCISE',
      'android.permission.health.WRITE_EXERCISE',
    ],
  },
  web: {
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#000000',
        image: './assets/images/splash-icon.png',
        imageWidth: 120,
      },
    ],
    'expo-sqlite',
    'expo-secure-store',
    'expo-localization',
    'expo-font',
    [
      'expo-notifications',
      {
        color: '#000000',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Pour ajouter des photos à tes séances et tes photos de progression.',
        cameraPermission: 'Pour prendre une photo de séance ou de progression.',
      },
    ],
    [
      'expo-media-library',
      {
        savePhotosPermission: 'Pour enregistrer l\'image de partage de ta séance.',
        isAccessMediaLocationEnabled: false,
      },
    ],
    [
      '@react-native-google-signin/google-signin',
      {
        iosUrlScheme: process.env.GOOGLE_IOS_URL_SCHEME ?? 'com.googleusercontent.apps.REPLACE_ME',
      },
    ],
    // T-113: Health Connect (spec 09 › Intégrations).
    // - `react-native-health-connect` adds the Health Connect rationale
    //   intent to the manifest (permissions are declared above). Dev-build-only;
    //   Expo Go resolves to the noop adapter.
    // - iOS HealthKit needs no config plugin: the local `prset-healthkit`
    //   Expo module (`modules/prset-healthkit/`) autolinks, and the two
    //   NSHealth usage descriptions are declared in `ios.infoPlist` above.
    'react-native-health-connect',
    // Health Connect's client library needs Android 8.0 (API 26); the Expo
    // template defaults to 24 and the manifest merger then fails the build.
    ['./plugins/withAndroidMinSdk', { minSdkVersion: 26 }],
    // H-010: Live Activity widget extension (local module
    // `modules/prset-live-activity` + `plugins/withLiveActivity.ts`): adds the
    // `PRSETWidget` target (WidgetKit/ActivityKit), the
    // `NSSupportsLiveActivities` key and the `group.app.prset.mobile` App
    // Group on the app and the widget. The T-016 notification remains the
    // behaviour wherever the module is unavailable (Expo Go, old iOS).
    './plugins/withLiveActivity',
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    stravaClientSecret: process.env.STRAVA_CLIENT_SECRET ?? '',
  },
};

export default config;
