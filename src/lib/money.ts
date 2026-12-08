// Bedragen rekenen we altijd in centen (integers) om afrondingsfouten te voorkomen.

export function parseEuro(raw: string): number | null {
  const m = raw.trim().replace(/\s/g, '').replace(/^€/, '').match(/^(-?)(\d{1,5})(?:[.,](\d{1,2}))?(-?)$/);
  if (!m) return null;
  const neg = m[1] === '-' || m[4] === '-';
  const cents = parseInt(m[2], 10) * 100 + (m[3] ? parseInt(m[3].padEnd(2, '0'), 10) : 0);
  return neg ? -cents : cents;
}

export function formatEuro(cents: number): string {
  const neg = cents < 0;
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100).toLocaleString('nl-NL');
  const rest = String(abs % 100).padStart(2, '0');
  return `${neg ? '-' : ''}€${euros},${rest}`;
}

/** 1240 -> "12.40" (formaat voor betaallinks) */
export function centsToDecimal(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}
