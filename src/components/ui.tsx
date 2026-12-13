import { Pressable, StyleSheet, Text, View, type ViewStyle, type TextStyle } from 'react-native';
import { useTheme, tagColor } from '../lib/theme';
import type { ReactNode } from 'react';

export function H2({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <Text style={{ fontSize: 30, fontWeight: '700', color: t.ink, marginTop: 8, marginBottom: 4 }}>{children}</Text>;
}
export function H3({ children, style }: { children: ReactNode; style?: TextStyle }) {
  const t = useTheme();
  return <Text style={[{ fontSize: 20, fontWeight: '700', color: t.ink }, style]}>{children}</Text>;
}
export function P({ children, mut, style }: { children: ReactNode; mut?: boolean; style?: TextStyle }) {
  const t = useTheme();
  return <Text style={[{ fontSize: 16, lineHeight: 23, color: mut ? t.mut : t.ink }, style]}>{children}</Text>;
}
export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.sea2, borderRadius: 14, padding: 14, marginBottom: 12 }, style]}>{children}</View>;
}
export function Tag({ label, cat }: { label: string; cat?: string }) {
  const t = useTheme();
  const c = tagColor(cat ?? '', t);
  return (
    <View style={{ backgroundColor: c.bg, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <Text style={{ color: c.fg, fontSize: 13, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}
export function Btn({ label, onPress, ghost, disabled, style }: { label: string; onPress: () => void; ghost?: boolean; disabled?: boolean; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.btn,
        ghost ? { borderWidth: 2, borderColor: t.line, backgroundColor: 'transparent' } : { backgroundColor: pressed ? t.accd : t.acc },
        disabled && { opacity: 0.5 },
        style,
      ]}>
      <Text style={{ color: ghost ? t.ink : '#fff', fontWeight: '600', fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
}
const s = StyleSheet.create({
  btn: { minHeight: 44, paddingHorizontal: 18, borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
});
