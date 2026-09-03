import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', gestureEnabled: false }}>
      <Stack.Screen name="intro" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="questionnaire" />
      <Stack.Screen name="permissions" />
      <Stack.Screen name="import" />
      <Stack.Screen name="backup" />
      <Stack.Screen name="done" />
    </Stack>
  );
}
