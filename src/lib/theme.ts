import { Platform, useColorScheme } from 'react-native';

const shared = {
  sea: '#0c4954', acc: '#ff5a1f', accd: '#d9430f', body: '#1c2326', lcd: '#cfe6ea', lcdInk: '#0b2a33',
  amber: '#f2b705', radioText: '#e8eef0', key: '#3a4449',
};
const light = { ...shared, bg: '#ffffff', ink: '#0b1f24', mut: '#4d6166', sea2: '#e4eff0', line: '#d3dfe0', ok: '#11795a', bad: '#b3261e' };
const dark = { ...shared, bg: '#061a1f', ink: '#e6efef', mut: '#9db3b6', sea2: '#0d2c33', line: '#1d3d44', ok: '#3fcf9a', bad: '#ff8a80' };
export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

// System fonts keep the app working in Expo Go with no font download.
export const MONO = Platform.OS === 'web' ? 'ui-monospace, Menlo, Consolas, monospace' : 'Menlo';

export const tagColor = (cat: string, t: Theme) =>
  cat === 'Distress' ? { bg: t.acc, fg: '#fff' }
  : cat === 'Urgency' ? { bg: t.amber, fg: '#1b1400' }
  : cat === 'Safety' ? { bg: t.sea, fg: '#fff' }
  : { bg: t.bg, fg: t.mut };
