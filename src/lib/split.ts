import type { Item } from './parseReceipt.ts';

export type Person = { id: string; name: string };
/** itemId -> lijst van personId's die (een deel van) dit artikel hadden */
export type Assignments = Record<string, string[]>;

export type Share = { personId: string; amount: number; items: { name: string; amount: number }[]; extra?: number };

/**
 * Verdeelt elk artikel gelijk over de mensen die het hadden. Centen die overblijven
 * gaan één voor één naar de eerste mensen in de lijst, zodat de som altijd klopt.
 */
export function computeShares(items: Item[], people: Person[], assignments: Assignments): Share[] {
  const shares = new Map<string, Share>(people.map((p) => [p.id, { personId: p.id, amount: 0, items: [] }]));

  for (const item of items) {
    const who = (assignments[item.id] ?? []).filter((id) => shares.has(id));
    if (who.length === 0) continue;
    const base = Math.trunc(item.price / who.length);
    let rest = item.price - base * who.length;
    const step = rest >= 0 ? 1 : -1;
    for (const id of who) {
      let part = base;
      if (rest !== 0) {
        part += step;
        rest -= step;
      }
      const s = shares.get(id)!;
      s.amount += part;
      s.items.push({ name: item.qty > 1 && who.length === 1 ? `${item.qty}x ${item.name}` : item.name, amount: part });
    }
  }
  return people.map((p) => shares.get(p.id)!);
}

export function unassigned(items: Item[], assignments: Assignments): Item[] {
  return items.filter((i) => !(assignments[i.id]?.length));
}

/**
 * Verdeelt een extra bedrag (fooi of afronding) naar rato van wat ieder al betaalt.
 * Restcenten gaan naar wie het grootste deel had, zodat de som altijd klopt.
 */
export function addExtra(shares: Share[], extra: number): Share[] {
  const base = shares.reduce((s, x) => s + Math.max(0, x.amount), 0);
  if (!extra || base <= 0) return shares;
  const parts = shares.map((x) => {
    const exact = (extra * Math.max(0, x.amount)) / base;
    return { x, part: Math.trunc(exact), frac: exact - Math.trunc(exact) };
  });
  let rest = extra - parts.reduce((s, p) => s + p.part, 0);
  const order = [...parts].sort((a, b) => Math.abs(b.frac) - Math.abs(a.frac) || b.x.amount - a.x.amount);
  const step = rest >= 0 ? 1 : -1;
  for (const p of order) {
    if (rest === 0) break;
    p.part += step;
    rest -= step;
  }
  return parts.map(({ x, part }) => (part ? { ...x, amount: x.amount + part, extra: part } : x));
}
