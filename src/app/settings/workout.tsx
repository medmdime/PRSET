import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Vibration, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PlateInventorySheet } from '@/components/settings/PlateInventorySheet';
import { RadioSheet, type RadioOption } from '@/components/settings/RadioSheet';
import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SegmentedRow } from '@/components/settings/SegmentedRow';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { clampRest, formatRest, isValidBar, REST_MAX_S, REST_MIN_S, REST_STEP_S } from '@/domain/settings-ranges';
import { timerSoundPreview } from '@/domain/timer-sound';
import { haptics } from '@/lib/haptics';
import { useSettings, type TimerSoundName, type WeightIncrement } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const REST_VALUES: number[] = [];
for (let s = REST_MIN_S; s <= REST_MAX_S; s += REST_STEP_S) REST_VALUES.push(s);

const SOUND_KEYS: TimerSoundName[] = ['bell', 'beep', 'clack'];
const INCREMENTS = ['1', '1.25', '2.5', '5'];
const WHEEL_ITEM_H = 48;

/** S3 · Séance (screen spec 08). Every control writes `useSettings` immediately. */
export default function WorkoutScreen() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const restAutoStart = useSettings((s) => s.restAutoStart);
  const timerVibration = useSettings((s) => s.timerVibration);
  const timerSound = useSettings((s) => s.timerSound);
  const timerSoundName = useSettings((s) => s.timerSoundName);
  const weightIncrement = useSettings((s) => s.weightIncrement);
  const weightUnit = useSettings((s) => s.weightUnit);
  const showRpe = useSettings((s) => s.showRpe);
  const previousAsPlaceholder = useSettings((s) => s.previousAsPlaceholder);
  const barKg = useSettings((s) => s.barKg);
  const plateInventory = useSettings((s) => s.plateInventory);
  const keepAwake = useSettings((s) => s.keepAwake);
  const supersetRestAfterLastOnly = useSettings((s) => s.supersetRestAfterLastOnly);
  const set = useSettings((s) => s.set);
  const restRef = useRef<SheetHandle>(null);
  const soundRef = useRef<SheetHandle>(null);
  const platesRef = useRef<SheetHandle>(null);
  const wheelListRef = useRef<FlatList<number>>(null);

  const barKey = barKg === 20 ? '20' : barKg === 15 ? '15' : barKg === 10 ? '10' : 'other';
  const [otherMode, setOtherMode] = useState(false);
  const showCustomBar = otherMode || barKey === 'other';
  const [customBar, setCustomBar] = useState(String(barKg));
  const [pendingRest, setPendingRest] = useState(restDefaultS);
  const pairs = plateInventory.reduce((a, p) => a + p.pairs, 0);
  const unitLabel = weightUnit === 'kg' ? t('units.kg') : t('units.lb');
  const soundLabel =
    timerSoundName === 'bell' ? t('settings.pages.workout.sounds.bell') : timerSoundName === 'beep' ? t('settings.pages.workout.sounds.beep') : t('settings.pages.workout.sounds.clack');
  const soundOptions: RadioOption[] = SOUND_KEYS.map((k) => ({
    key: k,
    label: k === 'bell' ? t('settings.pages.workout.sounds.bell') : k === 'beep' ? t('settings.pages.workout.sounds.beep') : t('settings.pages.workout.sounds.clack'),
  }));

  const openRest = () => {
    setPendingRest(restDefaultS);
    restRef.current?.present();
    const index = Math.max(0, REST_VALUES.indexOf(restDefaultS));
    requestAnimationFrame(() => {
      try {
        wheelListRef.current?.scrollToIndex({ index, animated: false });
      } catch {
        wheelListRef.current?.scrollToOffset({ offset: index * WHEEL_ITEM_H, animated: false });
      }
    });
  };

  const pickRestAt = (index: number, silent: boolean) => {
    const clamped = Math.min(REST_VALUES.length - 1, Math.max(0, index));
    const v = REST_VALUES[clamped];
    if (v == null) return;
    setPendingRest((prev) => {
      if (!silent && prev !== v) haptics.selection();
      return v;
    });
  };

  const onWheelScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    pickRestAt(Math.round(e.nativeEvent.contentOffset.y / WHEEL_ITEM_H), false);
  };

  return (
    <Screen title={t('settings.workout')} back={goBack}>
      <Section title={t('settings.pages.workout.timerSection')}>
        <Row label={t('settings.pages.workout.restDefault')} value={formatRest(restDefaultS)} chevron onPress={openRest} />
        <Toggle label={t('settings.pages.workout.restAutoStart')} value={restAutoStart} onValueChange={(v) => set({ restAutoStart: v })} />
        <Toggle label={t('settings.pages.workout.timerVibration')} value={timerVibration} onValueChange={(v) => set({ timerVibration: v })} />
        <Toggle label={t('settings.pages.workout.timerSound')} value={timerSound} onValueChange={(v) => set({ timerSound: v })} />
        {timerSound ? <Row label={t('settings.pages.workout.sound')} value={soundLabel} chevron onPress={() => soundRef.current?.present()} /> : null}
      </Section>
      <Section title={t('settings.pages.workout.keyboardSection')}>
        <SegmentedRow
          label={`${t('settings.pages.workout.increment')} (${unitLabel})`}
          options={INCREMENTS.map((v) => ({ key: v, label: v.replace('.', ',') }))}
          value={String(weightIncrement)}
          onChange={(k) => set({ weightIncrement: Number(k) as WeightIncrement })}
        />
        <Toggle label={t('settings.pages.workout.showRpe')} value={showRpe} onValueChange={(v) => set({ showRpe: v })} />
        <Toggle
          label={t('settings.pages.workout.previousPlaceholder')}
          description={t('settings.pages.workout.previousPlaceholderHint')}
          value={previousAsPlaceholder}
          onValueChange={(v) => set({ previousAsPlaceholder: v })}
        />
      </Section>
      <Section title={t('settings.pages.workout.barSection')}>
        <SegmentedRow
          label={`${t('settings.pages.workout.barWeight')} (${unitLabel})`}
          options={[
            { key: '20', label: '20' },
            { key: '15', label: '15' },
            { key: '10', label: '10' },
            { key: 'other', label: t('settings.pages.workout.barOther') },
          ]}
          value={showCustomBar ? 'other' : barKey}
          onChange={(k) => {
            if (k === 'other') {
              setOtherMode(true);
              setCustomBar(String(barKg));
            } else {
              setOtherMode(false);
              set({ barKg: Number(k) });
            }
          }}
        />
        {showCustomBar ? (
          <Field
            value={customBar}
            onChangeText={(txt) => {
              setCustomBar(txt);
              const n = Number(txt.replace(',', '.'));
              if (isValidBar(n)) set({ barKg: n });
            }}
            keyboardType="decimal-pad"
            error={customBar !== '' && !isValidBar(Number(customBar.replace(',', '.'))) ? t('errors.invalidNumber') : undefined}
          />
        ) : null}
        <Row
          label={t('settings.pages.workout.inventory')}
          value={t('settings.pages.workout.inventoryPairs', { count: pairs })}
          chevron
          onPress={() => platesRef.current?.present()}
        />
      </Section>
      <Section title={t('settings.pages.workout.duringSection')}>
        <Toggle label={t('settings.pages.workout.keepAwake')} value={keepAwake} onValueChange={(v) => set({ keepAwake: v })} />
        <Toggle label={t('settings.pages.workout.supersetRest')} value={supersetRestAfterLastOnly} onValueChange={(v) => set({ supersetRestAfterLastOnly: v })} />
      </Section>
      <Sheet ref={restRef} title={t('settings.pages.workout.restDefault')} snapPoints={['60%']}>
        <Text variant="numLg" tone="t1" align="center" tabular>
          {formatRest(pendingRest)}
        </Text>
        <View style={styles.wheelWrap}>
          <FlatList
            ref={wheelListRef}
            data={REST_VALUES}
            keyExtractor={(v) => String(v)}
            getItemLayout={(_d, index) => ({ length: WHEEL_ITEM_H, offset: WHEEL_ITEM_H * index, index })}
            snapToInterval={WHEEL_ITEM_H}
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.wheelContent}
            onMomentumScrollEnd={onWheelScrollEnd}
            onScrollEndDrag={onWheelScrollEnd}
            onScrollToIndexFailed={(info) => wheelListRef.current?.scrollToOffset({ offset: info.index * WHEEL_ITEM_H, animated: false })}
            renderItem={({ item }) => {
              const selected = item === pendingRest;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={formatRest(item)}
                  onPress={() => {
                    pickRestAt(REST_VALUES.indexOf(item), false);
                    try {
                      wheelListRef.current?.scrollToIndex({ index: Math.max(0, REST_VALUES.indexOf(item)), animated: true });
                    } catch {
                      /* snap handles position */
                    }
                  }}
                  style={[styles.wheelItem, selected ? { backgroundColor: c.s1, borderRadius: radius.md } : null]}
                >
                  <Text variant="num" tone={selected ? 't1' : 't3'} align="center" tabular>
                    {formatRest(item)}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>
        <Button
          title={t('common.ok')}
          onPress={() => {
            set({ restDefaultS: clampRest(pendingRest) });
            restRef.current?.dismiss();
          }}
        />
      </Sheet>
      <RadioSheet
        ref={soundRef}
        title={t('settings.pages.workout.sound')}
        options={soundOptions}
        value={timerSoundName}
        onChange={(k) => {
          const name = k as TimerSoundName;
          set({ timerSoundName: name });
          const preview = timerSoundPreview(name);
          Vibration.vibrate(preview.pattern);
          if (preview.haptic === 'success') haptics.success();
          else if (preview.haptic === 'medium') haptics.medium();
          else haptics.selection();
          soundRef.current?.dismiss();
        }}
      />
      <PlateInventorySheet ref={platesRef} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  wheelWrap: { height: WHEEL_ITEM_H * 5, marginVertical: space.md },
  wheelContent: { paddingVertical: WHEEL_ITEM_H * 2 },
  wheelItem: { height: WHEEL_ITEM_H, justifyContent: 'center' },
});
