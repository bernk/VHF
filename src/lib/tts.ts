import * as Speech from 'expo-speech';

/* Maps each station's voice key to a different installed English iOS voice. */
const KEYS = ['glassy', 'rounded', 'airy', 'buttery'];
let voices: string[] | null = null;

async function pickVoices() {
  if (voices) return voices;
  try {
    const all = await Speech.getAvailableVoicesAsync();
    const en = all.filter(v => /^en[-_](CA|US|GB|AU|IE)/i.test(v.language));
    // Prefer enhanced/premium voices, then a stable order so stations keep their voice.
    en.sort((a, b) => (a.quality === b.quality ? a.identifier.localeCompare(b.identifier) : a.quality === Speech.VoiceQuality.Enhanced ? -1 : 1));
    const picked: string[] = [];
    const seenNames = new Set<string>();
    for (const v of en) {
      if (seenNames.has(v.name)) continue;
      seenNames.add(v.name);
      picked.push(v.identifier);
      if (picked.length >= 4) break;
    }
    voices = picked;
  } catch {
    voices = [];
  }
  return voices;
}

export async function say(text: string, voiceKey = 'glassy'): Promise<void> {
  const vs = await pickVoices();
  const i = Math.max(0, KEYS.indexOf(voiceKey));
  const voice = vs.length ? vs[i % vs.length] : undefined;
  return new Promise(resolve => {
    Speech.speak(text, {
      language: 'en-CA',
      voice,
      rate: 1.0,
      onDone: () => resolve(),
      onStopped: () => resolve(),
      onError: () => resolve(),
    });
  });
}

export function hush() {
  Speech.stop().catch(() => {});
}
