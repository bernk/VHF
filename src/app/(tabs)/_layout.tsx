import { Tabs } from 'expo-router';
import { Text, type ColorValue } from 'react-native';
import { useTheme } from '../../lib/theme';

const icon = (glyph: string) => ({ color }: { color: ColorValue }) => <Text style={{ color, fontSize: 20 }}>{glyph}</Text>;

export default function TabLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: t.sea },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: t.acc,
        tabBarInactiveTintColor: t.mut,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.line },
        sceneStyle: { backgroundColor: t.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Practice', headerTitle: 'VHF radio trainer', tabBarIcon: icon('📻') }} />
      <Tabs.Screen name="learn" options={{ title: 'Procedures', tabBarIcon: icon('📖') }} />
      <Tabs.Screen name="phrases" options={{ title: 'Phrases', tabBarIcon: icon('💬') }} />
      <Tabs.Screen name="channels" options={{ title: 'Channels', tabBarIcon: icon('☰') }} />
    </Tabs>
  );
}
