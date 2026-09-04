import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { LineChart } from '@/components/charts/LineChart';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { GlowBackground } from '@/components/ui/GlowBackground';
import { Text } from '@/components/ui/Text';
import { IconCloud, IconFileText, IconPhone } from '@/components/ui/icons';
import { haptics } from '@/lib/haptics';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { spring } from '@/theme/motion';
import { radius, screenMargin, space, withAlpha } from '@/theme/tokens';

const SLIDES = [
  { title: 'onboarding.slide1', body: 'onboarding.slide1Body' },
  { title: 'onboarding.slide2', body: 'onboarding.slide2Body' },
  { title: 'onboarding.slide3', body: 'onboarding.slide3Body' },
] as const;

/** Fixed 1RM-curve mock for slide 2: static, no interaction (sparkline + reduced motion). */
const INTRO_CURVE = [
  { t: 1, v: 62 },
  { t: 2, v: 64 },
  { t: 3, v: 63 },
  { t: 4, v: 67 },
  { t: 5, v: 69 },
  { t: 6, v: 68 },
  { t: 7, v: 72 },
  { t: 8, v: 75 },
];

/** Card mocks: slide 1 = SetRow-like 3-line table, slide 2 = static line-curve mock,
 * slide 3 = phone + cloud + file-text icon composition. */
function SlideVisual({ index }: { index: number }) {
  const { c } = useTheme();
  if (index === 0) {
    return (
      <Card style={styles.visualCard}>
        <View style={styles.setRowCenter}>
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
        </View>
      </Card>
    );
  }
  if (index === 1) {
    return (
      <Card style={styles.visualCard}>
        <View pointerEvents="none" style={styles.chartWrap}>
          <LineChart data={INTRO_CURVE} height={240} sparkline reducedMotion />
        </View>
      </Card>
    );
  }
  return (
    <Card style={styles.visualCard}>
      <View style={styles.phoneWrap}>
        <View style={[styles.phoneCircle, { backgroundColor: c.s1 }]}>
          <IconPhone size={64} color={c.t1} />
        </View>
        <View style={styles.phoneRow}>
          <View style={[styles.phoneChip, { backgroundColor: c.s1 }]}>
            <IconCloud size={32} color={c.t1} />
          </View>
          <View style={[styles.phoneChip, { backgroundColor: c.s1 }]}>
            <IconFileText size={32} color={c.t1} />
          </View>
        </View>
      </View>
    </Card>
  );
}

function PageDot({ active, label, onGo }: { active: boolean; label: string; onGo: () => void }) {
  const { c } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      hitSlop={12}
      onPressIn={() => {
        scale.set(withSpring(0.8, spring('ui')));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, spring('ui')));
      }}
      onPress={onGo}
      style={styles.dotHit}
    >
      <Animated.View style={[styles.dotPage, { backgroundColor: active ? c.t1 : c.t4 }, animated]} />
    </Pressable>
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

  useEffect(() => {
    set({ onboardingStep: 'intro' });
  }, [set]);

  const goTo = (i: number) => {
    const next = Math.max(0, Math.min(SLIDES.length - 1, i));
    haptics.selection();
    setIndex(next);
    listRef.current?.scrollToOffset({ offset: next * width, animated: true });
  };

  return (
    <View style={[styles.fill, { backgroundColor: c.bg, paddingTop: insets.top + 24 }]}>
      {/* H-006: lava-nappe glow behind the slides; page background stays c.bg. */}
      <GlowBackground />
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.title}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item, index: i }) => (
          <View style={{ width }}>
            <View style={{ paddingHorizontal: screenMargin }}>
              <Pressable
                onPress={(e) => {
                  if (e.nativeEvent.locationX > width / 2 && i < SLIDES.length - 1) goTo(i + 1);
                }}
              >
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
              </Pressable>
            </View>
          </View>
        )}
      />
      <View
        style={[styles.dots, { marginBottom: insets.bottom + 16 + 56 + space.sm + 48 }]}
        accessibilityRole="tablist"
      >
        {SLIDES.map((s, i) => (
          <PageDot
            key={s.title}
            active={i === index}
            label={t('onboarding.slideOf', { n: i + 1, total: SLIDES.length })}
            onGo={() => goTo(i)}
          />
        ))}
      </View>
      <View style={[styles.dock, { paddingBottom: insets.bottom + 16 }]}>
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
  title: { marginTop: space.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.sm, paddingVertical: space.lg },
  dotHit: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  dotPage: { width: 8, height: 8, borderRadius: radius.pill },
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    gap: space.sm,
  },
  visualCard: { height: 360, justifyContent: 'center' },
  setRowCenter: { gap: space.sm },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 48, borderRadius: radius.row, paddingHorizontal: space.sm },
  dot: { width: 12, height: 12, borderRadius: radius.pill },
  fakeLine: { flex: 1, height: 12, borderRadius: radius.pill },
  fakeLineShort: { width: 48, height: 12, borderRadius: radius.pill },
  chartWrap: { justifyContent: 'center' },
  phoneWrap: { alignItems: 'center', gap: space.lg },
  phoneCircle: { width: 96, height: 96, borderRadius: radius.avatar, alignItems: 'center', justifyContent: 'center' },
  phoneRow: { flexDirection: 'row', gap: space.lg },
  phoneChip: { width: 64, height: 64, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
