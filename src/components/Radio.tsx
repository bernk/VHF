import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import type { RefObject } from 'react';
import { CH, chName } from '../lib/data';
import { useTheme, MONO } from '../lib/theme';

type Props = {
  ch: string; hi: boolean; tx: boolean; busy: boolean; rxName: string | null;
  canTalk: boolean; holdToTalk: boolean; spaceKey?: boolean;
  typed: string; setTyped: (s: string) => void; inputRef: RefObject<TextInputInstance | null>;
  onPttIn: () => void; onPttOut: () => void; onPttTap: () => void; onSend: () => void;
  onStep: (d: number) => void; on16: () => void; onPower: () => void;
  picker: boolean; setPicker: (b: boolean) => void; onPick: (c: string) => void;
  bottomInset: number;
};

export function Radio(p: Props) {
  const t = useTheme();
  const status = p.rxName ?? (p.tx ? 'Transmitting' : p.busy ? 'Listening…' : chName(p.ch) || 'Standby');
  const ind = (label: string, on: boolean) => <Text style={[s.ind, { opacity: on ? 1 : 0.18 }]}>{label}</Text>;
  return (
    <View style={[s.radio, { paddingBottom: 12 + p.bottomInset }]}>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Channel ${p.ch}. Change channel`} onPress={() => p.setPicker(true)} style={s.lcd}>
            <Text style={s.ch}>{p.ch}</Text>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {ind('HI', p.hi)}{ind('LO', !p.hi)}{ind('TX', p.tx)}{ind('RX', !!p.rxName)}{ind('···', p.busy)}
              </View>
              <Text numberOfLines={1} style={s.st}>{status.toUpperCase()}</Text>
            </View>
          </Pressable>
          <View style={s.keys}>
            <Key label="▼" a11y="Channel down" onPress={() => p.onStep(-1)} />
            <Key label="▲" a11y="Channel up" onPress={() => p.onStep(1)} />
            <Key label="16/9" a11y="Channel 16, press again for 9" onPress={p.on16} />
            <Key label="H/L" a11y="Toggle high or low power" onPress={p.onPower} />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={p.holdToTalk ? 'Push to talk: hold while speaking' : 'Send what you typed'}
          disabled={!p.canTalk}
          onPressIn={p.holdToTalk ? p.onPttIn : undefined}
          onPressOut={p.holdToTalk ? p.onPttOut : undefined}
          onPress={p.holdToTalk ? undefined : p.onPttTap}
          style={[s.ptt, p.tx && s.pttTx, !p.canTalk && { opacity: 0.55 }]}>
          <Text style={s.pttT}>PTT</Text>
          <Text style={s.pttS}>{p.holdToTalk ? (p.tx ? 'release to send' : p.spaceKey ? 'hold or space' : 'hold to talk') : 'tap to send'}</Text>
        </Pressable>
      </View>
      <View style={s.type}>
        <TextInput
          ref={p.inputRef}
          value={p.typed}
          onChangeText={p.setTyped}
          onSubmitEditing={p.onSend}
          placeholder={p.holdToTalk ? 'Or type a transmission…' : 'Type, or tap 🎤 on the keyboard to dictate'}
          placeholderTextColor="#7f9095"
          returnKeyType="send"
          autoCorrect={false}
          style={s.input}
        />
        <Pressable onPress={p.onSend} style={s.txBtn} accessibilityRole="button">
          <Text style={{ color: '#fff', fontWeight: '600' }}>TX</Text>
        </Pressable>
      </View>

      <Modal visible={p.picker} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => p.setPicker(false)}>
        <View style={{ flex: 1, backgroundColor: t.bg, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ fontSize: 24, fontWeight: '700', color: t.ink }}>Channel</Text>
            <Pressable onPress={() => p.setPicker(false)} style={{ marginLeft: 'auto', padding: 10 }}>
              <Text style={{ color: t.acc, fontWeight: '600', fontSize: 16 }}>Close</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CH.map(([id, name]) => (
              <Pressable
                key={id}
                onPress={() => p.onPick(id)}
                style={[s.pick, { backgroundColor: t.sea2, borderColor: id === p.ch ? t.acc : t.line }]}>
                <Text style={{ fontFamily: MONO, fontSize: 22, color: t.ink }}>{id}</Text>
                <Text style={{ fontSize: 11, color: t.mut, textAlign: 'center' }} numberOfLines={2}>{name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function Key({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress}
      style={({ pressed }) => [s.key, pressed && { transform: [{ translateY: 1 }], backgroundColor: '#4d5a60' }]}>
      <Text style={s.keyT}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  radio: { backgroundColor: '#1f2629', paddingHorizontal: 16, paddingTop: 12, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'stretch' },
  lcd: { backgroundColor: '#c8e2e7', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  ch: { fontFamily: MONO, fontSize: 44, color: '#0b2a33', minWidth: 72 },
  ind: { fontFamily: MONO, fontSize: 13, color: '#0b2a33' },
  st: { fontFamily: MONO, fontSize: 14, color: '#0b2a33', marginTop: 2 },
  keys: { flexDirection: 'row', gap: 8, marginTop: 10 },
  key: { flex: 1, minHeight: 44, borderRadius: 10, backgroundColor: '#3a4449', alignItems: 'center', justifyContent: 'center' },
  keyT: { color: '#e8eef0', fontSize: 17, fontWeight: '700' },
  ptt: { width: 104, borderRadius: 20, backgroundColor: '#ff5a1f', alignItems: 'center', justifyContent: 'center', gap: 4, borderBottomWidth: 5, borderBottomColor: '#7a2405' },
  pttTx: { backgroundColor: '#ff3b00', borderBottomWidth: 1, transform: [{ translateY: 4 }] },
  pttT: { color: '#fff', fontSize: 24, fontWeight: '800' },
  pttS: { color: '#fff', fontSize: 12, fontWeight: '600', opacity: 0.9 },
  type: { flexDirection: 'row', gap: 8, marginTop: 10 },
  input: { flex: 1, borderRadius: 10, backgroundColor: '#0f1416', color: '#e8eef0', paddingHorizontal: 12, minHeight: 44, fontSize: 16 },
  txBtn: { minHeight: 44, borderRadius: 10, backgroundColor: '#3a4449', paddingHorizontal: 16, justifyContent: 'center' },
  pick: { width: 100, minHeight: 64, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center', padding: 4 },
});
