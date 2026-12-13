import AsyncStorage from '@react-native-async-storage/async-storage';

export async function load<T>(key: string, fallback: T): Promise<T> {
  try {
    const v = await AsyncStorage.getItem('vhf:' + key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
export async function save(key: string, value: unknown) {
  try { await AsyncStorage.setItem('vhf:' + key, JSON.stringify(value)); } catch {}
}
