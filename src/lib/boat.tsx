import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { BOAT0, type Boat } from './data';
import { load, save } from './store';

type Ctx = { boat: Boat; setBoat: (b: Boat) => void; best: Record<string, number>; setBest: (id: string, score: number) => void };
const BoatCtx = createContext<Ctx>({ boat: BOAT0, setBoat: () => {}, best: {}, setBest: () => {} });

export function BoatProvider({ children }: { children: ReactNode }) {
  const [boat, setB] = useState<Boat>(BOAT0);
  const [best, setBestAll] = useState<Record<string, number>>({});
  useEffect(() => {
    load<Partial<Boat>>('boat', {}).then(b => setB({ ...BOAT0, ...b }));
    load<Record<string, number>>('best', {}).then(setBestAll);
  }, []);
  const setBoat = (b: Boat) => { setB(b); save('boat', b); };
  const setBest = (id: string, score: number) =>
    setBestAll(prev => {
      if (prev[id] != null && prev[id] >= score) return prev;
      const next = { ...prev, [id]: score };
      save('best', next);
      return next;
    });
  return <BoatCtx.Provider value={{ boat, setBoat, best, setBest }}>{children}</BoatCtx.Provider>;
}
export const useBoat = () => useContext(BoatCtx);
