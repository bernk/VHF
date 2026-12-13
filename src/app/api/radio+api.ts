import { handle, radioTurn } from '../../server/claude';

export function POST(request: Request) {
  return handle(request, radioTurn);
}
