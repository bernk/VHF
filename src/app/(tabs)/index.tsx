import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { SCEN, BOAT0, type Boat } from '../../lib/data';
import { useBoat } from '../../lib/boat';
import { useTheme, MONO } from '../../lib/theme';
import { sttAvailable } from '../../lib/stt';
import { Card, H2, H3, P, Tag } from '../../components/ui';

export default function Practice() {
  const t = useTheme();
  const { boat, setBoat, best } = useBoat();
  const [showBoat, setShowBoat] = useState(false);
  const field = (label: string, k: keyof Boat, numeric?: boolean) => (
    <View style={{ marginBottom: 10 }}>
      <Text style={{ color: t.mut, fontWeight: '600', fontSize: 14, marginBottom: 4 }}>{label}</Text>
      <TextInput
        defaultValue={boat[k]}
        keyboardType={numeric ? 'number-pad' : 'default'}
        autoCapitalize={k === 'call' ? 'characters' : 'words'}
        autoCorrect={false}
        onEndEditing={e => setBoat({ ...boat, [k]: e.nativeEvent.text.trim() || BOAT0[k] })}
        style={[s.input, { borderColor: t.line, color: t.ink, backgroundColor: t.bg }]}
      />
    </View>
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={[s.hero, { backgroundColor: t.sea }]}>
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '700', marginBottom: 6 }}>Talk to the radio, and it talks back</Text>
        <Text style={{ color: '#fff', opacity: 0.88, fontSize: 16, lineHeight: 22 }}>
          Pick a scenario and call on the radio. Claude plays the Coast Guard, Vessel Traffic, tug masters, marinas and bridge tenders, then grades your procedure.
        </Text>
      </View>
      {!sttAvailable && (
        <View style={s.warn}>
          <Text style={{ color: '#3b2c00', fontSize: 15, lineHeight: 21 }}>
            Running in Expo Go: hold-to-talk needs a development build. You can still speak: tap the text box on the radio and use the microphone key on your iPhone keyboard.
          </Text>
        </View>
      )}
      <H3 style={{ marginTop: 4, marginBottom: 10 }}>Scenarios</H3>
      {SCEN.map(sc => (
        <Pressable
          key={sc.id}
          accessibilityRole="button"
          onPress={() => router.push(`/session/${sc.id}`)}
          style={({ pressed }) => [s.sc, { backgroundColor: t.sea2, borderColor: pressed ? t.acc : 'transparent' }]}>
          <H3>{sc.t}</H3>
          <P mut style={{ fontSize: 15, marginVertical: 6 }}>{sc.goal}</P>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Tag label={sc.cat} cat={sc.cat} />
            <Tag label={sc.lvl} />
            {best[sc.id] != null && <Text style={{ marginLeft: 'auto', color: t.ok, fontFamily: MONO }}>best {best[sc.id]}</Text>}
          </View>
        </Pressable>
      ))}
      <Card style={{ marginTop: 8 }}>
        <Pressable onPress={() => setShowBoat(v => !v)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
          <H3>Your boat</H3>
          <Text style={{ marginLeft: 'auto', color: t.mut }}>{showBoat ? 'Hide' : `${boat.name} ▸`}</Text>
        </Pressable>
        {showBoat && (
          <View style={{ marginTop: 8 }}>
            {field('Vessel name', 'name')}
            {field('Call sign', 'call')}
            {field('MMSI', 'mmsi', true)}
            {field('Description', 'desc')}
            <P mut style={{ fontSize: 13 }}>Defaults are sample details, not a real vessel. Changes are saved on this phone.</P>
          </View>
        )}
      </Card>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  hero: { borderRadius: 18, padding: 18, marginBottom: 16 },
  warn: { backgroundColor: '#fff3cd', borderRadius: 12, padding: 12, marginBottom: 12 },
  sc: { borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 2 },
  input: { borderWidth: 2, borderRadius: 10, paddingHorizontal: 11, minHeight: 44, fontSize: 16 },
});
