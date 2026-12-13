import { handle, debrief } from '../../server/claude';

export async function POST(request: Request) {
  return handle(request, async (sc, p) => {
    const d = await debrief(sc, p);
    return { ...d, score: Math.max(0, Math.min(100, Math.round(d.score))) };
  });
}
