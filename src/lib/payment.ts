import { centsToDecimal, formatEuro } from './money.ts';
import type { Share } from './split.ts';

export type PaySettings = {
  myName: string;
  /** bunq.me-gebruikersnaam, zonder https://bunq.me/ */
  bunqMe: string;
  /** Een Tikkie-link die je zelf in de Tikkie-app maakte (open bedrag of vast bedrag) */
  tikkieLink: string;
  iban: string;
};

export const emptySettings: PaySettings = { myName: '', bunqMe: '', tikkieLink: '', iban: '' };

export function bunqMeLink(user: string, cents: number, description: string): string {
  const u = user.trim().replace(/^https?:\/\/bunq\.me\//i, '').replace(/\/.*$/, '');
  return `https://bunq.me/${encodeURIComponent(u)}/${centsToDecimal(cents)}/${encodeURIComponent(description.slice(0, 60))}`;
}

export function hasPayMethod(s: PaySettings): boolean {
  return Boolean(s.bunqMe.trim() || s.tikkieLink.trim() || s.iban.trim());
}

export function buildRequestMessage(opts: {
  personName: string;
  share: Share;
  merchant: string;
  settings: PaySettings;
}): string {
  const { personName, share, merchant, settings } = opts;
  const what = share.items.map((i) => i.name).join(', ') + (share.extra ? `, incl. ${formatEuro(share.extra)} fooi` : '');
  const amount = formatEuro(share.amount);
  const desc = merchant ? `Bon ${merchant}` : 'Bon';
  const lines = [`Hoi ${personName}! Jouw deel van de bon${merchant ? ` bij ${merchant}` : ''}: ${amount}`, `(${what})`, ''];

  if (settings.bunqMe.trim()) {
    lines.push(`Betalen kan hier: ${bunqMeLink(settings.bunqMe, share.amount, desc)}`);
  } else if (settings.tikkieLink.trim()) {
    lines.push(`Betalen via Tikkie: ${settings.tikkieLink.trim()}`);
    lines.push(`Vul daar ${amount} in.`);
  } else if (settings.iban.trim()) {
    lines.push(`Overmaken naar ${settings.iban.replace(/\s/g, '').toUpperCase()}${settings.myName ? ` t.n.v. ${settings.myName}` : ''}, o.v.v. "${desc}".`);
  }
  if (settings.myName) lines.push('', `Groet, ${settings.myName}`);
  return lines.join('\n');
}
