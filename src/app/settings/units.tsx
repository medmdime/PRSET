import { useRouter } from 'expo-router';
import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { RadioSheet, type RadioOption } from '@/components/settings/RadioSheet';
import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SegmentedRow } from '@/components/settings/SegmentedRow';
import { Screen } from '@/components/ui/Screen';
import type { SheetHandle } from '@/components/ui/Sheet';
import { initI18n } from '@/i18n';
import { useSettings, type Language } from '@/store/settings';
import type { WeekStart } from '@/domain/streak';

const WEEK_OPTIONS: WeekStart[] = ['monday', 'sunday', 'saturday'];
const LANG_OPTIONS: Language[] = ['system', 'fr', 'en'];

/** S2 · Unités & format (screen spec 08). */
export default function UnitsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };
  const weightUnit = useSettings((s) => s.weightUnit);
  const distanceUnit = useSettings((s) => s.distanceUnit);
  const lengthUnit = useSettings((s) => s.lengthUnit);
  const weekStart = useSettings((s) => s.weekStart);
  const language = useSettings((s) => s.language);
  const set = useSettings((s) => s.set);
  const weekRef = useRef<SheetHandle>(null);
  const langRef = useRef<SheetHandle>(null);

  const weekLabel = weekStart === 'monday' ? t('weekdays.long.monday') : weekStart === 'sunday' ? t('weekdays.long.sunday') : t('weekdays.long.saturday');
  const langLabel = language === 'system' ? t('settings.pages.units.languageSystem') : language === 'fr' ? 'Français' : 'English';
  const weekOptions: RadioOption[] = WEEK_OPTIONS.map((k) => ({
    key: k,
    label: k === 'monday' ? t('weekdays.long.monday') : k === 'sunday' ? t('weekdays.long.sunday') : t('weekdays.long.saturday'),
  }));
  const langOptions: RadioOption[] = LANG_OPTIONS.map((k) => ({
    key: k,
    label: k === 'system' ? t('settings.pages.units.languageSystem') : k === 'fr' ? 'Français' : 'English',
  }));

  return (
    <Screen title={t('settings.units')} back={goBack}>
      <Section>
        <SegmentedRow
          label={t('settings.pages.units.weight')}
          options={[
            { key: 'kg', label: t('units.kg') },
            { key: 'lb', label: t('units.lb') },
          ]}
          value={weightUnit}
          onChange={(k) => set({ weightUnit: k as 'kg' | 'lb' })}
        />
        <SegmentedRow
          label={t('settings.pages.units.distance')}
          options={[
            { key: 'km', label: t('units.km') },
            { key: 'mi', label: t('units.mi') },
          ]}
          value={distanceUnit}
          onChange={(k) => set({ distanceUnit: k as 'km' | 'mi' })}
        />
        <SegmentedRow
          label={t('settings.pages.units.length')}
          options={[
            { key: 'cm', label: t('units.cm') },
            { key: 'in', label: t('units.in') },
          ]}
          value={lengthUnit}
          onChange={(k) => set({ lengthUnit: k as 'cm' | 'in' })}
        />
      </Section>
      <Section title={t('settings.pages.units.calendar')}>
        <Row label={t('settings.pages.units.weekStart')} caption={t('settings.pages.units.weekStartHint')} value={weekLabel} chevron onPress={() => weekRef.current?.present()} />
      </Section>
      <Section title={t('settings.pages.units.languageSection')}>
        <Row label={t('settings.pages.units.language')} value={langLabel} chevron onPress={() => langRef.current?.present()} />
      </Section>
      <RadioSheet
        ref={weekRef}
        title={t('settings.pages.units.weekStart')}
        options={weekOptions}
        value={weekStart}
        onChange={(k) => {
          set({ weekStart: k as WeekStart });
          weekRef.current?.dismiss();
        }}
      />
      <RadioSheet
        ref={langRef}
        title={t('settings.pages.units.language')}
        options={langOptions}
        value={language}
        onChange={(k) => {
          const next = k as Language;
          set({ language: next });
          initI18n(next);
          langRef.current?.dismiss();
        }}
      />
    </Screen>
  );
}
