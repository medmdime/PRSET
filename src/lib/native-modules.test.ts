import { beforeEach, describe, expect, test } from 'bun:test';

import {
  KNOWN_NATIVE_MODULES,
  missingNativeModules,
  reportMissingNativeModule,
  reportedMissingNativeModules,
  resetReportedNativeModules,
  type NativeModuleProbes,
  nativeModuleProbesFor,
} from './native-modules';

const ok = (): void => {};
const fail = (): void => {
  throw new Error('no native module');
};

beforeEach(() => {
  resetReportedNativeModules();
});

describe('missingNativeModules', () => {
  test('empty when every probe passes', () => {
    expect(
      missingNativeModules({
        'react-native-mmkv': ok,
        PrsetLiveActivity: ok,
        'expo-blur': ok,
        'expo-haptics': ok,
        'expo-image': ok,
      }),
    ).toEqual([]);
  });

  test('lists only the probes that throw, in known-module order', () => {
    expect(
      missingNativeModules({
        'expo-image': fail,
        'react-native-mmkv': ok,
        PrsetLiveActivity: fail,
        'expo-blur': ok,
        'expo-haptics': ok,
      }),
    ).toEqual(['PrsetLiveActivity', 'expo-image']);
  });

  test('a missing probe entry counts as available (not installed, not probed)', () => {
    expect(missingNativeModules({})).toEqual([]);
  });

  test('runtime reports join the probed list without duplicates', () => {
    reportMissingNativeModule('react-native-mmkv');
    reportMissingNativeModule('react-native-mmkv');
    expect(missingNativeModules({ 'react-native-mmkv': fail })).toEqual(['react-native-mmkv']);
    expect(reportedMissingNativeModules()).toEqual(['react-native-mmkv']);
  });

  test('runtime reports surface even where no probe ran', () => {
    reportMissingNativeModule('expo-haptics');
    expect(missingNativeModules({})).toEqual(['expo-haptics']);
  });

  test('reset clears runtime reports', () => {
    reportMissingNativeModule('expo-image');
    resetReportedNativeModules();
    expect(missingNativeModules({})).toEqual([]);
    expect(reportedMissingNativeModules()).toEqual([]);
  });

  test('a module that only exists on iOS is not probed on Android', () => {
    const everything: NativeModuleProbes = {
      'react-native-mmkv': () => {},
      PrsetLiveActivity: () => {
        throw new Error('not in this build');
      },
      'expo-blur': () => {},
    };
    expect(missingNativeModules(nativeModuleProbesFor('android', everything))).toEqual([]);
    expect(missingNativeModules(nativeModuleProbesFor('ios', everything))).toEqual(['PrsetLiveActivity']);
  });

  test('known list covers the five optional modules', () => {
    expect([...KNOWN_NATIVE_MODULES]).toEqual([
      'react-native-mmkv',
      'PrsetLiveActivity',
      'expo-blur',
      'expo-haptics',
      'expo-image',
    ]);
  });
});
