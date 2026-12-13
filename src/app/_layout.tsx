import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BoatProvider } from '../lib/boat';
import { useTheme } from '../lib/theme';

export default function RootLayout() {
  const t = useTheme();
  return (
    <BoatProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.sea },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: t.bg },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="session/[id]" options={{ title: '', headerBackTitle: 'Scenarios' }} />
      </Stack>
    </BoatProvider>
  );
}
