// Generates the radio sound effects as small WAV files (run once: node scripts/make-sounds.mjs).
import { writeFileSync, mkdirSync } from 'node:fs';
const RATE = 22050;
function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767 | 0, i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}
// band-limited noise burst with exponential decay (a simple squelch tail)
function squelch(dur, vol) {
  const n = Math.floor(RATE * dur), out = new Array(n);
  let lp = 0, hp = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    lp += 0.45 * (w - lp);           // low-pass
    hp = 0.9 * (hp + lp - prev); prev = lp; // high-pass
    out[i] = hp * vol * Math.exp(-4 * i / n);
  }
  return out;
}
function beep(dur, freq, vol) {
  const n = Math.floor(RATE * dur);
  return Array.from({ length: n }, (_, i) => Math.sin(2 * Math.PI * freq * i / RATE) * vol * Math.min(1, (n - i) / 200));
}
const dir = new URL('../assets/sounds/', import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL('squelch-short.wav', dir), wav(squelch(0.12, 0.6)));
writeFileSync(new URL('squelch-tail.wav', dir), wav(squelch(0.28, 0.8)));
writeFileSync(new URL('beep.wav', dir), wav(beep(0.06, 1400, 0.25)));
console.log('sounds written');
