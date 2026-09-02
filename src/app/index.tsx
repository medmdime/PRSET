import { Redirect } from 'expo-router';

// Entry: onboarding (ticket T-020) decides between /onboarding and the tabs.
// Until then, go straight to the Workout tab — the centre of the app.
export default function Index() {
  return <Redirect href="/(tabs)/workout" />;
}
