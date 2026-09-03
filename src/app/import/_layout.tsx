import { Stack } from 'expo-router';

/** CSV import flow (ticket T-071): tutorial+preview, mapping, progress. */
export default function ImportLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="mapping" />
      <Stack.Screen name="progress" />
    </Stack>
  );
}
