import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LEARN } from '../../lib/data';
import { useTheme, MONO } from '../../lib/theme';
import { Btn, Card, H2, H3, P, Tag } from '../../components/ui';

const CAT: Record<string, string> = { d: 'Distress', u: 'Urgency', s: 'Safety' };

export default function Learn() {
  const t = useTheme();
  const [open, setOpen] = useState<number | null>(1);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <P mut style={{ fontSize: 17, marginBottom: 16 }}>The calls you'll actually make, in the order of how often you'll need them. Each one links to a practice scenario.</P>
      {LEARN.map((l, i) => (
        <Card key={l.t}>
          <Pressable onPress={() => setOpen(open === i ? null : i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
            <H3 style={{ flex: 1 }}>{l.t}</H3>
            <Tag label={l.tag[0]} cat={CAT[l.tag[1]]} />
          </Pressable>
          {open === i && (
            <View style={{ marginTop: 8, gap: 8 }}>
              {l.pre && <P>{l.pre}</P>}
              {l.script && (
                <View style={{ backgroundColor: t.bg, borderLeftWidth: 4, borderLeftColor: t.acc, borderRadius: 8, padding: 10, gap: 4 }}>
                  {l.script.map(([lab, line], k) => (
                    <Text key={k} style={{ color: t.ink, fontSize: 16, lineHeight: 22 }}>
                      {lab ? <Text style={{ color: t.mut, fontSize: 13, fontWeight: '600' }}>{lab}  </Text> : null}
                      <Text style={{ fontWeight: '700' }}>{line}</Text>
                    </Text>
                  ))}
                </View>
              )}
              {l.tbl && l.tbl.map(([c, d]) => (
                <View key={c} style={{ flexDirection: 'row', gap: 12, borderBottomWidth: 1, borderBottomColor: t.line, paddingVertical: 6 }}>
                  <Text style={{ fontFamily: MONO, fontSize: 18, color: t.ink, width: 40 }}>{c}</Text>
                  <P style={{ flex: 1 }}>{d}</P>
                </View>
              ))}
              {l.tips && l.tips.map((tip, k) => (
                <View key={k} style={{ flexDirection: 'row', gap: 8 }}>
                  <Text style={{ color: t.acc, fontSize: 16 }}>•</Text>
                  <P style={{ flex: 1 }}>{tip}</P>
                </View>
              ))}
              {l.dlg && l.dlg.map(([who, line], k) => (
                <View key={k} style={{ backgroundColor: t.bg, borderRadius: 10, padding: 10 }}>
                  <Text style={{ color: t.mut, fontSize: 13, fontWeight: '600' }}>{who}</Text>
                  <P>{line}</P>
                </View>
              ))}
              <Btn label="Practise this" onPress={() => router.push(`/session/${l.sc}`)} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
            </View>
          )}
        </Card>
      ))}
      <P mut style={{ fontSize: 13 }}>
        Sources: IMO Standard Marine Communication Phrases (Res. A.918(22)); CPS West Coast VHF channel list; Canadian Coast Guard, Radio Aids to Marine Navigation 2026, Part 3; 33 CFR 117.1051. Training aid only; always follow current official guidance and your ROC(M) course.
      </P>
    </ScrollView>
  );
}
