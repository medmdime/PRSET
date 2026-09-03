import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Wordmark } from '@/components/brand/Wordmark';
import { Text } from '@/components/ui/Text';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space, withAlpha } from '@/theme/tokens';

const SLIDES = [
  { title: 'onboarding.slide1', body: 'onboarding.slide1Body' },
  { title: 'onboarding.slide2', body: 'onboarding.slide2Body' },
  { title: 'onboarding.slide3', body: 'onboarding.slide3Body' },
] as const;

/** Card mocks: slide 1 = SetRow-like 3-line table, slide 2 = fake line chart
 * via 4 Views, slide 3 = lock icon. No images needed (ticket T-070). */
function SlideVisual({ index }: { index: number }) {
  const { c } = useTheme();
  if (index === 0) {
    return (
      <Card>
        {[0, 1, 2].map((r) => (
          <View
            key={r}
            style={[styles.setRow, r === 1 ? { backgroundColor: withAlpha(c.success, 0.08) } : null]}
          >
            <View style={[styles.dot, { backgroundColor: r === 1 ? c.success : c.t4 }]} />
            <View style={[styles.fakeLine, { backgroundColor: c.s2 }]} />
            <View style={[styles.fakeLineShort, { backgroundColor: c.s2 }]} />
          </View>
        ))}
      </Card>
    );
  }
  if (index === 1) {
    return (
      <Card>
        <View style={styles.bars}>
          {[38, 64, 52, 96].map((h, i) => (
            <View key={i} style={[styles.bar, { height: h, backgroundColor: c.s2 }]} />
          ))}
        </View>
      </Card>
    );
  }
  return (
    <Card>
      <View style={styles.lockWrap}>
        <View style={[styles.lockCircle, { backgroundColor: c.s1 }]}>
          <Text variant="hLg">🔒</Text>
        </View>
      </View>
    </Card>
  );
}

/** Intro 0.2 (spec 01 §0.2): 3 swipeable promises, then start. */
export default function IntroScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);
  const set = useSettings((s) => s.set);
  const pageWidth = width - screenMargin * 2;

  useEffect(() => {
    set({ onboardingStep: 'intro' });
  }, [set]);

  return (
    <View style={[styles.fill, { backgroundColor: c.bg, paddingTop: insets.top + 24 }]}>
      <View style={styles.wordmarkWrap}>
        <Wordmark size={40} />
      </View>
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.title}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / pageWidth))}
        renderItem={({ item, index: i }) => (
          <View style={{ width: pageWidth, marginHorizontal: screenMargin }}>
            <View
              accessible
              accessibilityRole="summary"
              accessibilityLabel={t('onboarding.slideOf', { n: i + 1, total: SLIDES.length })}
            >
              <SlideVisual index={i} />
              <Text variant="hLg" style={styles.title}>
                {t(item.title)}
              </Text>
              <Text variant="body" tone="t2" numberOfLines={2}>
                {t(item.body)}
              </Text>
            </View>
          </View>
        )}
      />
      <View style={styles.dots} accessibilityRole="tablist">
        {SLIDES.map((s, i) => (
          <Pressable
            key={s.title}
            accessibilityRole="tab"
            accessibilityLabel={t('onboarding.slideOf', { n: i + 1, total: SLIDES.length })}
            accessibilityState={{ selected: i === index }}
            hitSlop={12}
            onPress={() => {
              setIndex(i);
              listRef.current?.scrollToOffset({ offset: i * pageWidth });
            }}
            style={styles.dotHit}
          >
            <View style={[styles.dotPage, { backgroundColor: i === index ? c.t1 : c.t4 }]} />
          </Pressable>
        ))}
      </View>
      <View style={[styles.dock, { paddingBottom: insets.bottom + space.lg }]}>
        <Button
          title={t('onboarding.start')}
          size="lg"
          onPress={() => {
            set({ onboardingStep: 'profile' });
            router.push('/onboarding/profile');
          }}
        />
        <Button
          title={t('onboarding.haveAccount')}
          variant="ghost"
          size="md"
          onPress={() => router.push('/onboarding/backup?mode=restore')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  wordmarkWrap: { alignItems: 'center', marginBottom: space.lg },
  title: { marginTop: space.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.sm, paddingVertical: space.lg },
  dotHit: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  dotPage: { width: 8, height: 8, borderRadius: 4 },
  dock: { paddingHorizontal: screenMargin, gap: space.sm },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 48, borderRadius: 10, paddingHorizontal: space.sm },
  dot: { width: 12, height: 12, borderRadius: 6 },
  fakeLine: { flex: 1, height: 12, borderRadius: 6 },
  fakeLineShort: { width: 48, height: 12, borderRadius: 6 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, height: 120 },
  bar: { flex: 1, borderRadius: 4 },
  lockWrap: { alignItems: 'center', paddingVertical: space.xl },
  lockCircle: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
});
