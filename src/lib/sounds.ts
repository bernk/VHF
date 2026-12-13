import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

let ready = false;
const players: Record<string, AudioPlayer> = {};
const SOURCES = {
  short: require('../../assets/sounds/squelch-short.wav'),
  tail: require('../../assets/sounds/squelch-tail.wav'),
  beep: require('../../assets/sounds/beep.wav'),
};

export async function initAudio() {
  if (ready) return;
  ready = true;
  try {
    // Play even with the ring/silent switch on silent, like a real radio speaker.
    await setAudioModeAsync({ playsInSilentMode: true });
  } catch {}
}

export function play(name: keyof typeof SOURCES) {
  try {
    let p = players[name];
    if (!p) p = players[name] = createAudioPlayer(SOURCES[name]);
    p.seekTo(0);
    p.play();
  } catch {}
}
