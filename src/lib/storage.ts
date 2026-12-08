import AsyncStorage from '@react-native-async-storage/async-storage';
import { emptySettings, type PaySettings } from './payment.ts';

const KEY = 'splitbon.settings.v1';

export async function loadSettings(): Promise<PaySettings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...emptySettings, ...JSON.parse(raw) } : emptySettings;
  } catch {
    return emptySettings;
  }
}

export async function saveSettings(s: PaySettings): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}

const NAMES_KEY = 'splitbon.names.v1';

/** Namen van eerdere bonnen, meest recent eerst. */
export async function loadRecentNames(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(NAMES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function rememberNames(names: string[], previous: string[]): Promise<string[]> {
  const seen = new Set<string>();
  const next = [...names, ...previous].filter((n) => {
    const k = n.trim().toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 16);
  await AsyncStorage.setItem(NAMES_KEY, JSON.stringify(next));
  return next;
}
