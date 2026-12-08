import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { newId, type Item } from './parseReceipt.ts';
import { emptySettings, type PaySettings } from './payment.ts';
import type { Assignments, Person } from './split.ts';
import { loadRecentNames, loadSettings, rememberNames, saveSettings } from './storage.ts';

type State = {
  merchant: string;
  items: Item[];
  total: number | null;
  people: Person[];
  assignments: Assignments;
  sent: Record<string, boolean>;
  settings: PaySettings;
  /** Wat er echt is afgerekend, incl. fooi. null = gelijk aan de som van de artikelen. */
  paid: number | null;
  recentNames: string[];
};

type Store = State & {
  startBon: (b: { merchant: string | null; items: Item[]; total: number | null }) => void;
  setMerchant: (m: string) => void;
  updateItem: (id: string, patch: Partial<Item>) => void;
  addItem: () => void;
  removeItem: (id: string) => void;
  addPerson: (name: string) => void;
  removePerson: (id: string) => void;
  toggle: (itemId: string, personId: string) => void;
  setAll: (itemId: string) => void;
  markSent: (personId: string) => void;
  setSettings: (s: PaySettings) => void;
  setPaid: (cents: number | null) => void;
  saveNames: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({
    merchant: '',
    items: [],
    total: null,
    people: [],
    assignments: {},
    sent: {},
    settings: emptySettings,
    paid: null,
    recentNames: [],
  });

  useEffect(() => {
    loadRecentNames().then((recentNames) => setState((s) => ({ ...s, recentNames })));
    loadSettings().then((settings) =>
      setState((s) => ({
        ...s,
        settings,
        // Jij betaalde de bon, dus jij staat er standaard tussen.
        people: s.people.length ? s.people : [{ id: 'me', name: settings.myName || 'Ik' }],
      })),
    );
  }, []);

  const store = useMemo<Store>(
    () => ({
      ...state,
      startBon: ({ merchant, items, total }) =>
        setState((s) => ({
          ...s,
          merchant: merchant ?? '',
          items,
          total,
          // Nieuwe bon: alleen jij; eerdere namen staan klaar als snelknoppen.
          people: s.people.filter((p) => p.id === 'me'),
          assignments: {},
          sent: {},
          paid: null,
        })),
      setMerchant: (merchant) => setState((s) => ({ ...s, merchant })),
      updateItem: (id, patch) =>
        setState((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),
      addItem: () => setState((s) => ({ ...s, items: [...s.items, { id: newId(), name: '', qty: 1, price: 0 }] })),
      removeItem: (id) => setState((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) })),
      addPerson: (name) =>
        setState((s) => ({ ...s, people: [...s.people, { id: newId(), name: name.trim() }] })),
      removePerson: (id) =>
        setState((s) => ({
          ...s,
          people: s.people.filter((p) => p.id !== id),
          assignments: Object.fromEntries(Object.entries(s.assignments).map(([k, v]) => [k, v.filter((x) => x !== id)])),
        })),
      toggle: (itemId, personId) =>
        setState((s) => {
          const cur = s.assignments[itemId] ?? [];
          const next = cur.includes(personId) ? cur.filter((x) => x !== personId) : [...cur, personId];
          return { ...s, assignments: { ...s.assignments, [itemId]: next } };
        }),
      setAll: (itemId) =>
        setState((s) => {
          const cur = s.assignments[itemId] ?? [];
          const all = cur.length === s.people.length ? [] : s.people.map((p) => p.id);
          return { ...s, assignments: { ...s.assignments, [itemId]: all } };
        }),
      markSent: (personId) => setState((s) => ({ ...s, sent: { ...s.sent, [personId]: true } })),
      setPaid: (paid) => setState((s) => ({ ...s, paid })),
      saveNames: () => {
        const names = state.people.filter((p) => p.id !== 'me').map((p) => p.name);
        rememberNames(names, state.recentNames).then((recentNames) => setState((s) => ({ ...s, recentNames })));
      },
      setSettings: (settings) => {
        saveSettings(settings);
        setState((s) => ({
          ...s,
          settings,
          people: s.people.map((p) => (p.id === 'me' ? { ...p, name: settings.myName || 'Ik' } : p)),
        }));
      },
    }),
    [state],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore buiten StoreProvider');
  return s;
}
