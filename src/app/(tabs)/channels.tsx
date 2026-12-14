import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { CHTABLE } from '../../lib/data';
import { useTheme, MONO } from '../../lib/theme';
import { P } from '../../components/ui';

export default function Channels() {
  const t = useTheme();
  const [q, setQ] = useState('');
  const ql = q.trim().toLowerCase();
  const groups = CHTABLE.map(([g, rows, r]) => ({ g, r, rows: rows.filter(x => !ql || `${x[0]} ${x[2]} ${g}`.toLowerCase().includes(ql)) })).filter(x => x.rows.length);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <P mut style={{ fontSize: 17, marginBottom: 12 }}>Canadian Pacific channel plan for VHF/FM marine radio, from the CPS channel list.</P>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search channel or use, e.g. 66A, marina, traffic"
        placeholderTextColor={t.mut}
        autoCorrect={false}
        clearButtonMode="while-editing"
        style={{ borderWidth: 2, borderColor: t.line, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, color: t.ink, fontSize: 16, marginBottom: 10 }}
      />
      {groups.map(({ g, r, rows }) => (
        <View key={g} style={{ marginBottom: 8 }}>
          <Text style={{ backgroundColor: r ? '#5b2a1a' : t.sea, color: '#fff', fontWeight: '700', fontSize: 17, padding: 8, borderRadius: 6, overflow: 'hidden' }}>{g}</Text>
          {rows.map(([c, mhz, use]) => (
            <View key={g + c} style={{ flexDirection: 'row', gap: 10, paddingVertical: 7, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: t.line }}>
              <Text style={{ fontFamily: MONO, fontSize: 18, color: t.ink, width: 46 }}>{c}</Text>
              <View style={{ flex: 1 }}>
                <P>{use}</P>
                <Text style={{ color: t.mut, fontSize: 13 }}>{mhz} MHz</Text>
              </View>
            </View>
          ))}
        </View>
      ))}
      {!groups.length && <P mut>No channel matches.</P>}
      <P mut style={{ fontSize: 13, marginTop: 8 }}>
        From the CPS Pacific Mainland District list (Feb 2012), for information only. VTS sector names confirmed against CCG Radio Aids to Marine Navigation 2026. Channels can change: check current official publications.
      </P>
    </ScrollView>
  );
}
