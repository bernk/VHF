import type { Boat } from './data';

export type LogItem =
  | { k: 'ev'; text: string }
  | { k: 'coach'; text: string }
  | { k: 'me'; name: string; ch: string; hi: boolean; text: string }
  | { k: 'st'; name: string; ch: string; text: string };

export type RadioReply = { tx: { station: string; text: string }[]; switch_to: string | null; coach: string; complete: boolean };
export type Debrief = { score: number; summary: string; items: { label: string; ok: boolean; note: string }[]; ideal: string };

export type SessionPayload = { id: string; boat: Boat; log: LogItem[]; ch: string; hi: boolean; freeText: string };

/*
 * The Claude calls run in the Expo dev server on your computer (src/app/api/*+api.ts),
 * so the API key never goes to the phone. In development a relative URL resolves to
 * the dev server automatically. Set EXPO_PUBLIC_API_URL to point at a deployed server.
 */
const BASE = process.env.EXPO_PUBLIC_API_URL ?? '';

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Server error ${r.status}`);
  return j as T;
}

export const askStations = (p: SessionPayload) => post<RadioReply>('/api/radio', p);
export const askDebrief = (p: SessionPayload) => post<Debrief>('/api/debrief', p);
