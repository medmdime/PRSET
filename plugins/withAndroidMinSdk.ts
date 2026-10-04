// Config plugin: raises the Android minimum SDK version.
//
// Health Connect's client library (pulled in by `react-native-health-connect`)
// declares minSdk 26, and the manifest merger refuses an app with a lower one
// — the Expo template defaults to 24. The Expo Gradle plugins read
// `android.minSdkVersion` from `gradle.properties`, so setting that one
// property is enough; no build-properties package is needed for a single value.
//
// Android 8.0 (API 26) is also what the rest-timer notification with a native
// countdown (`modules/prset-timer-notif`) requires.

import type { ConfigPlugin } from '@expo/config-plugins';
import { withGradleProperties } from '@expo/config-plugins';

const KEY = 'android.minSdkVersion';

const withAndroidMinSdk: ConfigPlugin<{ minSdkVersion: number }> = (config, { minSdkVersion }) =>
  withGradleProperties(config, (config) => {
    const value = String(minSdkVersion);
    const existing = config.modResults.find((item) => item.type === 'property' && item.key === KEY);
    if (existing && existing.type === 'property') existing.value = value;
    else config.modResults.push({ type: 'property', key: KEY, value });
    return config;
  });

export default withAndroidMinSdk;
