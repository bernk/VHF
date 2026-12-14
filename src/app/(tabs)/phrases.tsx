import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ALPHA, NUMS, PROW, MARK, AMB, SIG, DIG, phon } from '../../lib/data';
import { useTheme, MONO } from '../../lib/theme';
import { sttAvailable, startListening, stopListening } from '../../lib/stt';
import { Btn, Card, H3, P } from '../../components/ui';

const norm = (s: string) => s.toLowerCase().replace(/alpha/g, 'alfa').replace(/juliet\b/g, 'juliett').replace(/whisky/g, 'whiskey')
  .replace(/x ray|xray/g, 'x-ray').replace(/nine\b/g, 'niner').replace(/\b0\b/g, 'zero').replace(/[^a-z\- ]/g, ' ').replace(/\s+/g, ' ').trim();

function newCs() {
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const p = ['CF', 'CG', 'VA', 'VC', 'VE', 'VG', 'CY'][Math.floor(Math.random() * 7)];
  return p + L[Math.floor(Math.random() * 26)] + String(1000 + Math.floor(Math.random() * 9000));
}

export default function Phrases() {
  const t = useTheme();
  const [cs, setCs] = useState('CFR4821');
  const [val, setVal] = useState('');
  const [res, setRes] = useState<{ ok: boolean; text: string } | null>(null);
  const [listening, setListening] = useState(false);

  const check = (txt: string) => {
    const got = norm(txt.replace(/\d/g, d => ' ' + DIG[+d] + ' '));
    const ok = got === norm(phon(cs));
    setRes({ ok, text: (ok ? 'Correct: ' : 'Expected: ') + phon(cs) });
    Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
  };
  const next = () => { setCs(newCs()); setVal(''); setRes(null); };

  const grid = (items: { big: string; label: string; small?: string }[], min = 98) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {items.map(i => (
        <View key={i.big + i.label} style={{ backgroundColor: t.sea2, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 10, minWidth: min, flexGrow: 1 }}>
          <Text style={{ color: t.ink, fontSize: 16 }}>
            <Text style={{ color: t.acc, fontSize: 22, fontWeight: '700' }}>{i.big} </Text>{i.label}
          </Text>
          {i.small ? <Text style={{ color: t.mut, fontSize: 13 }}>{i.small}</Text> : null}
        </View>
      ))}
    </View>
  );
  const cards = (items: string[][]) => (
    <View style={{ gap: 8 }}>
      {items.map(([b, d]) => (
        <View key={b} style={{ backgroundColor: t.sea2, borderRadius: 10, padding: 10 }}>
          <Text style={{ color: t.ink, fontSize: 18, fontWeight: '700' }}>{b}</Text>
          <P>{d}</P>
        </View>
      ))}
    </View>
  );
  const head = (s: string) => <H3 style={{ marginTop: 18, marginBottom: 8 }}>{s}</H3>;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <P mut style={{ fontSize: 17, marginBottom: 12 }}>Spelling, numbers, prowords and the SMCP message markers.</P>
      <Card style={{ gap: 10 }}>
        <H3>Call sign drill</H3>
        <P>Say or type this call sign phonetically, the way you'd send it on air.</P>
        <Text style={{ fontFamily: MONO, fontSize: 38, letterSpacing: 3, color: t.acc }}>{cs}</Text>
        <TextInput
          value={val}
          onChangeText={setVal}
          onSubmitEditing={() => check(val)}
          placeholder="Charlie Foxtrot Romeo four eight…"
          placeholderTextColor={t.mut}
          returnKeyType="done"
          autoCorrect={false}
          multiline={false}
          style={{ borderWidth: 2, borderColor: t.line, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, color: t.ink, backgroundColor: t.bg, fontSize: 16 }}
        />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Btn label="Check" onPress={() => check(val)} />
          {sttAvailable && (
            <Pressable
              onPressIn={async () => {
                setVal(''); setRes(null); setListening(true);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                const ok = await startListening({
                  onText: setVal,
                  onEnd: text => { setListening(false); if (text) check(text); },
                  onError: () => setListening(false),
                }, ALPHA);
                if (!ok) setListening(false);
              }}
              onPressOut={stopListening}
              style={{ minHeight: 44, paddingHorizontal: 18, borderRadius: 99, borderWidth: 2, borderColor: listening ? t.acc : t.line, justifyContent: 'center' }}>
              <Text style={{ color: t.ink, fontWeight: '600' }}>{listening ? 'Listening…' : 'Hold to say it'}</Text>
            </Pressable>
          )}
          <Btn ghost label="New call sign" onPress={next} />
        </View>
        {res && <Text style={{ color: res.ok ? t.ok : t.bad, fontWeight: '600', fontSize: 16 }}>{res.text}</Text>}
      </Card>

      {head('Phonetic alphabet')}
      {grid(ALPHA.map(w => ({ big: w[0], label: w })))}
      {head('Numbers')}
      {grid(NUMS.map(n => ({ big: n[0], label: n[1], small: n[2] })))}
      <P mut style={{ fontSize: 13, marginTop: 6 }}>Say numbers digit by digit: 150 is "one five zero", 2.5 is "two decimal five". Rudder angles are the exception.</P>
      {head('Prowords')}
      {cards(PROW)}
      {head('Message markers')}
      <P style={{ marginBottom: 8 }}>VTS and coast stations put one of these in front of a message so its intent can't be missed. Use them yourself when it helps.</P>
      {cards(MARK)}
      {head('Say it without ambiguity')}
      {AMB.map(([dont, say]) => (
        <View key={dont} style={{ borderBottomWidth: 1, borderBottomColor: t.line, paddingVertical: 8 }}>
          <Text style={{ color: t.mut, fontSize: 14 }}>Don't say: {dont}</Text>
          <Text style={{ color: t.ink, fontSize: 16, fontWeight: '700' }}>{say}</Text>
        </View>
      ))}
      {head('Signal reports')}
      {cards(SIG)}
    </ScrollView>
  );
}
