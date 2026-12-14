/*
 * Push-to-talk speech recognition.
 *
 * Uses the expo-speech-recognition native module (Apple's on-device/Siri speech
 * recognizer) when it is in the binary. Expo Go does NOT include that module, so in
 * Expo Go `sttAvailable` is false and the app falls back to typing, where the iOS
 * keyboard's microphone key gives you dictation. Build a development build
 * (see README) to get real hold-to-talk.
 */
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import type { ExpoSpeechRecognitionModuleType } from 'expo-speech-recognition/build/ExpoSpeechRecognitionModule.types';

function load(): ExpoSpeechRecognitionModuleType | null {
  if (Platform.OS === 'web') {
    // In the browser, use the Web Speech API (Chrome, Edge, Safari) through the package's web module.
    const w = typeof window !== 'undefined' ? (window as any) : null;
    if (!w || !(w.SpeechRecognition || w.webkitSpeechRecognition)) return null;
    return require('expo-speech-recognition').ExpoSpeechRecognitionModule;
  }
  return requireOptionalNativeModule<ExpoSpeechRecognitionModuleType>('ExpoSpeechRecognition');
}
const mod = load();
export const sttAvailable = !!mod;

// Words the recognizer should expect on marine VHF.
const CONTEXT = [
  'MAYDAY', 'PAN-PAN', 'SECURITE', 'Seelonce', 'over', 'out', 'roger', 'wilco', 'say again',
  'this is', 'channel', 'one six', 'six eight', 'six six alfa', 'eight three alfa', 'Victoria Coast Guard Radio',
  'Victoria Traffic', 'Alfa', 'Bravo', 'Charlie', 'Foxtrot', 'Juliett', 'Kilo', 'November', 'Romeo', 'Sierra',
  'X-ray', 'Zulu', 'niner', 'decimal', 'Point Atkinson', 'Ballenas', 'Kestrel', 'Sea Otter',
];

type Handlers = { onText: (text: string) => void; onEnd: (finalText: string) => void; onError: (code: string) => void };

let finals = '';
let partial = '';
let subs: { remove: () => void }[] = [];

function clear() {
  subs.forEach(s => s.remove());
  subs = [];
}

export async function startListening(h: Handlers, extraWords: string[] = []): Promise<boolean> {
  if (!mod) return false;
  const perm = await mod.requestPermissionsAsync();
  if (!perm.granted) { h.onError('not-allowed'); return false; }
  clear();
  finals = ''; partial = '';
  subs.push(mod.addListener('result', e => {
    const t = e.results[0]?.transcript ?? '';
    if (e.isFinal) { finals = (finals + ' ' + t).trim(); partial = ''; }
    else partial = t;
    h.onText((finals + ' ' + partial).trim());
  }));
  subs.push(mod.addListener('error', e => {
    if (e.error !== 'aborted' && e.error !== 'no-speech') h.onError(e.error);
  }));
  subs.push(mod.addListener('end', () => {
    const text = (finals + ' ' + partial).trim();
    clear();
    h.onEnd(text);
  }));
  mod.start({
    lang: 'en-US',
    interimResults: true,
    continuous: true,
    addsPunctuation: false,
    iosTaskHint: 'dictation',
    contextualStrings: [...CONTEXT, ...extraWords],
  });
  return true;
}

export function stopListening() {
  try { mod?.stop(); } catch {}
}
export function abortListening() {
  clear();
  try { mod?.abort(); } catch {}
}
