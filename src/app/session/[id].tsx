import { useEffect, useReducer, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance, type TextInputInstance } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { SCEN, CHIDS, phon } from '../../lib/data';
import { useBoat } from '../../lib/boat';
import { useTheme, MONO } from '../../lib/theme';
import { askDebrief, askStations, type Debrief, type LogItem } from '../../lib/api';
import { say, hush } from '../../lib/tts';
import { initAudio, play } from '../../lib/sounds';
import { sttAvailable, startListening, stopListening, abortListening } from '../../lib/stt';
import { Radio } from '../../components/Radio';
import { usePttKey, spaceKeyAvailable } from '../../lib/usePttKey';
import { Btn, Card, H3, P } from '../../components/ui';

type DebState = { kind: 'none' } | { kind: 'offer'; goal: boolean } | { kind: 'loading' } | { kind: 'error' } | { kind: 'done'; d: Debrief };

export default function Session() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sc = SCEN.find(s => s.id === id);
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { boat: myBoat, setBest } = useBoat();
  const vessel = sc?.boat ?? myBoat;

  const [, render] = useReducer((x: number) => x + 1, 0);
  const log = useRef<LogItem[]>([]);
  const st = useRef({ ch: sc?.ch ?? '16', hi: true, started: false, busy: false, tx: false, done: false, freeText: '' });
  const alive = useRef(true);
  const [briefOpen, setBriefOpen] = useState(true);
  const [rxName, setRxName] = useState<string | null>(null);
  const [live, setLive] = useState('');
  const [typed, setTyped] = useState('');
  const [freeDraft, setFreeDraft] = useState('');
  const [picker, setPicker] = useState(false);
  const [deb, setDeb] = useState<DebState>({ kind: 'none' });
  const inputRef = useRef<TextInputInstance>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const cancelled = useRef(false);
  const holding = useRef(false);

  // Hold Space on a hardware keyboard to key the radio (web build; see usePttKey).
  const pttRef = useRef({ in: () => {}, out: () => {} });
  usePttKey(
    () => { if (sttAvailable) pttRef.current.in(); else inputRef.current?.focus(); },
    () => { if (sttAvailable) pttRef.current.out(); },
    true,
  );

  useEffect(() => {
    alive.current = true;
    initAudio();
    return () => { alive.current = false; hush(); abortListening(); };
  }, []);

  if (!sc) return <View style={{ padding: 16 }}><P>Scenario not found.</P></View>;
  const S = st.current;
  const set = (patch: Partial<typeof S>) => { Object.assign(S, patch); render(); };
  const push = (m: LogItem) => { log.current = [...log.current, m]; render(); setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50); };
  const ev = (text: string) => push({ k: 'ev', text });
  const payload = () => ({ id: sc.id, boat: vessel, log: log.current, ch: S.ch, hi: S.hi, freeText: S.freeText });

  function restart() {
    hush(); abortListening();
    log.current = [];
    Object.assign(S, { ch: sc!.ch, hi: true, started: false, busy: false, tx: false, done: false, freeText: '' });
    setDeb({ kind: 'none' }); setBriefOpen(true); setRxName(null); setLive(''); render();
  }

  async function turnOn() {
    if (sc!.free) {
      const f = freeDraft.trim();
      if (!f) return;
      S.freeText = f;
    }
    await initAudio();
    play('tail');
    set({ started: true });
    setBriefOpen(false);
    ev(`Radio on. Channel ${S.ch}, high power.`);
    if (sc!.open) await playTx(sc!.open.map(o => ({ station: o.name, text: o.text, voice: o.voice })));
  }

  async function playTx(txs: { station: string; text: string; voice: string }[]) {
    for (const x of txs) {
      if (!alive.current) return;
      push({ k: 'st', name: x.station, ch: S.ch, text: x.text });
      setRxName(x.station);
      play('short');
      await say(x.text, x.voice);
      if (!alive.current) return;
      play('tail');
      setRxName(null);
    }
  }

  async function transmit(text: string) {
    push({ k: 'me', name: vessel.name, ch: S.ch, hi: S.hi, text });
    if (!sc!.free && !sc!.st.some(s => s.ch.includes(S.ch))) {
      set({ busy: true });
      await new Promise(r => setTimeout(r, 2200));
      set({ busy: false });
      ev('No response.');
      return;
    }
    set({ busy: true });
    let res;
    try {
      res = await askStations(payload());
    } catch (e: any) {
      set({ busy: false });
      ev(e?.message?.includes('Network request failed')
        ? 'Can’t reach the dev server. Is `npx expo start` still running on your computer, on the same Wi‑Fi?'
        : e?.message || 'Static… no readable reply. Try that transmission again.');
      return;
    }
    set({ busy: false });
    if (!alive.current) return;
    const voices = ['glassy', 'rounded', 'airy', 'buttery'];
    const txs = res.tx.filter(x => x.text).map(x => {
      const known = sc!.st.find(s => s.name === x.station);
      return { station: x.station, text: x.text, voice: known?.voice ?? voices[[...x.station].reduce((a, c) => a + c.charCodeAt(0), 0) % 4] };
    });
    if (!txs.length) ev('No response.');
    await playTx(txs);
    if (!alive.current) return;
    if (res.coach) push({ k: 'coach', text: res.coach });
    if (res.switch_to) ev(`Asked to go to channel ${res.switch_to}. Use ▲▼ or tap the display.`);
    if (res.complete && !S.done) { S.done = true; setDeb({ kind: 'offer', goal: true }); }
    else if (!S.done && log.current.filter(m => m.k === 'me').length >= 2) setDeb(d => (d.kind === 'none' ? { kind: 'offer', goal: false } : d));
  }

  /* ---- push to talk ---- */
  async function pttIn() {
    if (!S.started || S.busy || S.tx || rxName) return;
    hush();
    cancelled.current = false;
    holding.current = true;
    set({ tx: true });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    const ok = await startListening({
      onText: setLive,
      onEnd: text => {
        if (!alive.current) return;
        set({ tx: false }); setLive('');
        play('short');
        if (cancelled.current) return;
        if (!text) ev('Nothing was picked up. Hold the button the whole time you speak.');
        else transmit(text);
      },
      onError: code => {
        if (!alive.current) return;
        set({ tx: false }); setLive('');
        ev(code === 'not-allowed' ? 'Microphone or speech recognition not allowed. Allow it in Settings, or type instead.' : `Microphone problem (${code}). Try again, or type.`);
      },
    }, [vessel.name, ...sc!.st.map(s => s.name)]);
    if (!ok) set({ tx: false });
    // Released before the recognizer finished starting (e.g. during the permission prompt).
    else if (!holding.current) stopListening();
  }
  function pttOut() {
    holding.current = false;
    if (S.tx) stopListening();
  }
  pttRef.current = { in: pttIn, out: pttOut };

  function sendTyped() {
    const v = typed.trim();
    if (!S.started || S.busy || S.tx) return;
    if (!v) { inputRef.current?.focus(); return; }
    setTyped('');
    hush();
    play('short');
    transmit(v);
  }

  function setCh(c: string) {
    if (S.tx || c === S.ch) return;
    S.ch = c; play('beep'); Haptics.selectionAsync().catch(() => {});
    if (S.started) ev(`Switched to channel ${c}`); else render();
  }
  const step = (d: number) => { const i = CHIDS.indexOf(S.ch); setCh(CHIDS[(i + d + CHIDS.length) % CHIDS.length]); };

  async function runDebrief() {
    setDeb({ kind: 'loading' });
    try {
      const d = await askDebrief(payload());
      if (!alive.current) return;
      setBest(sc!.id, d.score);
      setDeb({ kind: 'done', d });
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 100);
    } catch {
      setDeb({ kind: 'error' });
    }
  }

  const canTalk = S.started && !S.busy && !rxName;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 44}>
      <Stack.Screen options={{ title: sc.t }} />
      <View style={[s.brief, { backgroundColor: t.sea }]}>
        <Pressable onPress={() => setBriefOpen(o => !o)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 32 }}>
          <Text style={{ color: '#ffd2c1', fontWeight: '600' }}>{briefOpen ? 'Hide briefing ▾' : 'Briefing ▸'}</Text>
          <Text style={{ color: '#fff', opacity: 0.8, marginLeft: 'auto', fontSize: 13 }}>{sc.cat} · {sc.lvl}</Text>
        </Pressable>
        {briefOpen && (
          <View style={{ gap: 6, marginTop: 4 }}>
            <Text style={s.briefT}>{S.freeText || sc.sit}</Text>
            <Text style={[s.briefT, { fontSize: 14, opacity: 0.85 }]}>
              Your vessel: {vessel.name}, call sign {vessel.call} ({phon(vessel.call)}), MMSI {vessel.mmsi}. {vessel.desc}.
            </Text>
            <View style={s.goal}><Text style={s.briefT}><Text style={{ fontWeight: '700' }}>Goal: </Text>{sc.goal}</Text></View>
          </View>
        )}
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 8 }} keyboardShouldPersistTaps="handled">
        {!S.started && (
          <Card>
            {sc.free && (
              <>
                <Text style={{ color: t.mut, fontWeight: '600', marginBottom: 4 }}>Your situation and who you are calling</Text>
                <TextInput
                  value={freeDraft}
                  onChangeText={setFreeDraft}
                  multiline
                  placeholder="e.g. I'm entering Nanaimo harbour and want to ask the Port of Nanaimo for a berth at the visitor docks."
                  placeholderTextColor={t.mut}
                  style={{ borderWidth: 2, borderColor: t.line, borderRadius: 10, padding: 10, minHeight: 80, color: t.ink, backgroundColor: t.bg, fontSize: 16, marginBottom: 8 }}
                />
              </>
            )}
            <P style={{ marginBottom: 10 }}>
              {sttAvailable
                ? `Hold the orange PTT button${spaceKeyAvailable ? ' (or the spacebar)' : ''} to talk. Release to send.`
                : 'In Expo Go, talk by tapping the text box under the radio and pressing the microphone key on the keyboard, then tap TX. A development build adds real hold-to-talk.'}{' '}
              Stations answer out loud, so turn your volume up.
            </P>
            <Btn label="Turn the radio on" onPress={turnOn} disabled={!!sc.free && !freeDraft.trim()} style={{ alignSelf: 'flex-start' }} />
          </Card>
        )}

        {log.current.map((m, i) => {
          if (m.k === 'ev') return <Text key={i} style={[s.ev, { color: t.mut }]}>{m.text}</Text>;
          if (m.k === 'coach') return (
            <View key={i} style={[s.coach, { borderColor: t.acc }]}>
              <Text style={{ color: t.ink, fontSize: 15 }}><Text style={{ color: t.acc, fontWeight: '700' }}>Coach: </Text>{m.text}</Text>
            </View>
          );
          const me = m.k === 'me';
          return (
            <View key={i} style={[s.msg, me ? { alignSelf: 'flex-end', backgroundColor: t.sea } : { backgroundColor: t.sea2 }]}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: me ? '#bfe0e4' : t.mut }}>
                {m.name}  <Text style={{ fontFamily: MONO }}>CH {m.ch}{me ? (m.hi ? ' · HI' : ' · LO') : ''}</Text>
              </Text>
              <Text style={{ color: me ? '#fff' : t.ink, fontSize: 16, lineHeight: 22 }}>{m.text}</Text>
            </View>
          );
        })}
        {S.tx && (
          <View style={[s.msg, { alignSelf: 'flex-end', backgroundColor: t.sea, opacity: 0.7 }]}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#bfe0e4' }}>{vessel.name}  transmitting</Text>
            <Text style={{ color: '#fff', fontStyle: 'italic', fontSize: 16 }}>{live || '…'}</Text>
          </View>
        )}

        {deb.kind === 'offer' && (
          <Card style={{ gap: 10 }}>
            <P style={{ fontWeight: deb.goal ? '700' : '400' }}>{deb.goal ? 'Goal reached. Ready for your debrief?' : 'Finish whenever you like.'}</P>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn label="Debrief" onPress={runDebrief} />
              <Btn ghost label="Start over" onPress={restart} />
            </View>
          </Card>
        )}
        {deb.kind === 'loading' && <Card><P>Reviewing your transmissions…</P></Card>}
        {deb.kind === 'error' && <Card style={{ gap: 10 }}><P>The debrief didn’t come through.</P><Btn label="Try again" onPress={runDebrief} style={{ alignSelf: 'flex-start' }} /></Card>}
        {deb.kind === 'done' && (
          <Card style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Text style={{ fontSize: 56, fontWeight: '800', color: t.acc }}>{deb.d.score}</Text>
              <P style={{ flex: 1 }}>{deb.d.summary}</P>
            </View>
            {deb.d.items.map((it, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 6 }}>
                <Text style={{ fontWeight: '700', fontSize: 18, width: 22, color: it.ok ? t.ok : t.bad }}>{it.ok ? '✓' : '✗'}</Text>
                <View style={{ flex: 1 }}>
                  <P>{it.label}</P>
                  <Text style={{ color: t.mut, fontSize: 14 }}>{it.note}</Text>
                </View>
              </View>
            ))}
            <H3 style={{ marginTop: 6 }}>Model call</H3>
            <View style={{ backgroundColor: t.bg, borderLeftWidth: 4, borderLeftColor: t.acc, borderRadius: 8, padding: 10 }}>
              <Text style={{ color: t.ink, fontWeight: '700', fontSize: 16, lineHeight: 22 }}>{deb.d.ideal}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <Btn label="Try again" onPress={restart} />
              <Btn ghost label="Hear the model call" onPress={() => { play('short'); say(deb.d.ideal, 'rounded'); }} />
            </View>
          </Card>
        )}
      </ScrollView>

      <Radio
        ch={S.ch} hi={S.hi} tx={S.tx} busy={S.busy} rxName={rxName}
        canTalk={canTalk} holdToTalk={sttAvailable} spaceKey={spaceKeyAvailable}
        typed={typed} setTyped={setTyped} inputRef={inputRef}
        onPttIn={pttIn} onPttOut={pttOut} onPttTap={sendTyped} onSend={sendTyped}
        onStep={step} on16={() => setCh(S.ch === '16' ? '09' : '16')}
        onPower={() => { S.hi = !S.hi; play('beep'); S.started ? ev(S.hi ? 'High power (25 W)' : 'Low power (1 W)') : render(); }}
        picker={picker} setPicker={setPicker} onPick={c => { setCh(c); setPicker(false); }}
        bottomInset={insets.bottom}
      />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  brief: { paddingHorizontal: 16, paddingVertical: 10 },
  briefT: { color: '#fff', fontSize: 15, lineHeight: 21 },
  goal: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 10, padding: 8 },
  ev: { alignSelf: 'center', fontSize: 13, textAlign: 'center' },
  coach: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 12, padding: 10 },
  msg: { maxWidth: '88%', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, alignSelf: 'flex-start' },
});
