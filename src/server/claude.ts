/*
 * Server-only code: imported by the +api routes, which run inside the Expo dev server
 * (Node) on your computer, never on the phone. The Anthropic SDK reads ANTHROPIC_API_KEY
 * from the environment (.env is loaded by the Expo CLI), or an `ant auth login` profile.
 */
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { SCEN, BOAT0, phon, type Boat, type Scenario } from '../lib/data';
import type { LogItem, SessionPayload } from '../lib/api';

const MODEL = 'claude-opus-5-5';
let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

const RadioSchema = z.object({
  tx: z.array(z.object({ station: z.string(), text: z.string() })),
  switch_to: z.string().nullable(),
  coach: z.string(),
  complete: z.boolean(),
});
const DebriefSchema = z.object({
  score: z.number().int(),
  summary: z.string(),
  items: z.array(z.object({ label: z.string(), ok: z.boolean(), note: z.string() })),
  ideal: z.string(),
});

/* Only accept what the app really sends, so the route isn't an open relay to Claude. */
const str = (v: unknown, max: number) => String(v ?? '').slice(0, max);
export function readPayload(body: any): { sc: Scenario; p: SessionPayload } {
  const sc = SCEN.find(s => s.id === body?.id);
  if (!sc) throw new HttpError(400, 'Unknown scenario');
  const b = body.boat ?? {};
  const boat: Boat = sc.boat ?? {
    name: str(b.name, 40) || BOAT0.name, call: str(b.call, 12) || BOAT0.call,
    mmsi: str(b.mmsi, 12) || BOAT0.mmsi, desc: str(b.desc, 120) || BOAT0.desc,
  };
  const log: LogItem[] = (Array.isArray(body.log) ? body.log : []).slice(-80).map((m: any) => ({
    k: ['ev', 'coach', 'me', 'st'].includes(m?.k) ? m.k : 'ev',
    text: str(m?.text, 800), name: str(m?.name, 60), ch: str(m?.ch, 4), hi: !!m?.hi,
  }));
  return { sc, p: { id: sc.id, boat, log, ch: str(body.ch, 4), hi: !!body.hi, freeText: str(body.freeText, 1000) } };
}

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function transcript(log: LogItem[]) {
  return log.filter(m => m.k !== 'coach').map(m =>
    m.k === 'ev' ? `(${m.text})`
    : m.k === 'me' ? `[CH ${m.ch}, ${m.hi ? 'high power' : 'LOW power'}] ${m.name} (TRAINEE): "${m.text}"`
    : m.k === 'st' ? `[CH ${m.ch}] ${m.name}: "${m.text}"` : '',
  ).join('\n') || '(nothing yet)';
}

function stationBlock(sc: Scenario, freeText: string) {
  if (sc.free) return `The trainee described this situation: """${freeText}"""\nYou decide which realistic station(s) would be listening and answer (e.g. Canadian Coast Guard "Victoria Coast Guard Radio", VTS "Victoria Traffic", a marina, a port, another vessel). Use real Pacific Northwest call signs and channels where you are confident; otherwise invent plausible fictional names. A station only hears the channel it really monitors.`;
  return 'Stations you play (each hears ONLY the channels listed for it):\n' + sc.st.map(s => `- "${s.name}" listens on channels ${s.ch.join(', ')}. ${s.role}`).join('\n');
}

async function structured<T extends z.ZodType>(schema: T, prompt: string, effort: 'low' | 'medium'): Promise<z.infer<T>> {
  const res = await anthropic().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    // If a safety classifier declines, the API retries on a fallback model in the same call.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort, format: zodOutputFormat(schema) },
    messages: [{ role: 'user', content: prompt }],
  });
  if (res.stop_reason === 'refusal') throw new HttpError(502, 'The station declined to answer that one.');
  if (!res.parsed_output) throw new HttpError(502, 'No readable reply.');
  return res.parsed_output as z.infer<T>;
}

export async function radioTurn(sc: Scenario, p: SessionPayload) {
  const v = p.boat;
  const prompt = `You are the radio simulation engine of a marine VHF radio training app set in the Pacific Northwest (British Columbia / Washington). You voice every OTHER station on the air. You NEVER speak for the trainee.

SCENARIO: ${sc.t}
Situation given to the trainee: ${sc.free ? p.freeText : sc.sit}
Trainee's goal: ${sc.goal}
Trainee's vessel: ${v.name}, call sign ${v.call} (spoken "${phon(v.call)}"), MMSI ${v.mmsi}, ${v.desc}.

${stationBlock(sc, p.freeText)}

RADIO LOG SO FAR (oldest first):
${transcript(p.log)}

The trainee is now on channel ${p.ch}, ${p.hi ? 'high power (25 W)' : 'LOW power (1 W)'}. Their latest transmission is the last trainee line above.

RULES
- Reply exactly as real, professional VHF operators would: concise, standard prowords (this is, over, out, roger, say again, stand by), IMO SMCP phrasing and message markers where natural. Not chatty.
- Write everything as it is spoken aloud: numbers as words digit by digit ("one six", "two two zero degrees", "one decimal five miles", times "one four three zero"), channels like "six six alfa", call signs in the phonetic alphabet. No digits, no abbreviations, no symbols.
- A station only answers if it would hear the trainee on channel ${p.ch} at that power. If none would hear, return an empty tx list.
- Words come from speech-to-text and may be garbled ("may day", "pan pan", missing punctuation, homophones). Be generous with transcription errors, but react realistically to PROCEDURE errors: if the call is unclear, incomplete or misses key info, the station asks for it or says "say again", like on the real radio. Never teach or explain inside radio speech.
- If a station tells the trainee to change channel, set "switch_to" to that channel id (like "68" or "83A"), else null. From then on that station only hears the new channel.
- Usually one transmission; two only if two different stations would genuinely both transmit now. Each under 70 words.
- "coach": if the trainee just made a clear procedural mistake, one short sentence on what to fix (plain English, digits allowed), else "".
- "complete": true only once the goal is fully met and the exchange closed, or the scenario has naturally ended.`;
  return structured(RadioSchema, prompt, 'low');
}

export async function debrief(sc: Scenario, p: SessionPayload) {
  const v = p.boat;
  const prompt = `You are an experienced Canadian ROC(M) marine radio instructor. Grade the TRAINEE's radio procedure in this practice exchange. Be fair, specific and encouraging, and judge procedure, not speech-to-text glitches (spoken text was transcribed automatically, so ignore spelling, punctuation and homophones).

Scenario: ${sc.t}
Situation: ${sc.free ? p.freeText : sc.sit}
Goal: ${sc.goal}
Trainee vessel: ${v.name}, call sign ${v.call}, MMSI ${v.mmsi}, ${v.desc}.

Checklist to grade (one item each, in order):
${sc.rub.map((r, i) => `${i + 1}. ${r}`).join('\n')}

Radio log:
${transcript(p.log)}

Give: "score" 0-100; "summary" in two sentences; "items" with one entry per checklist item (short label, ok true/false, a one-sentence note citing what they said); "ideal": the trainee's key transmission rewritten as an ideal model call, as spoken.`;
  return structured(DebriefSchema, prompt, 'medium');
}

export async function handle(request: Request, fn: (sc: Scenario, p: SessionPayload) => Promise<unknown>) {
  try {
    const { sc, p } = readPayload(await request.json());
    return Response.json(await fn(sc, p));
  } catch (e: any) {
    if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
    const status = typeof e?.status === 'number' ? e.status : 500;
    const msg =
      status === 401 ? 'The server has no valid Anthropic API key. Check .env and restart Expo.'
      : status === 429 ? 'Too many calls just now. Wait a minute, then transmit again.'
      : e?.message?.includes('Could not resolve authentication') ? 'No Anthropic API key found. Add ANTHROPIC_API_KEY to .env and restart Expo.'
      : 'Static… no readable reply. Try again.';
    console.warn('[vhf api]', status, e?.message);
    return Response.json({ error: msg }, { status });
  }
}
