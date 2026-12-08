// Haalt regels met artikelen en prijzen uit de OCR-tekst van een (Nederlandse) kassabon.
// Werkt op tekstregels; de OCR-laag zorgt dat naam en prijs op dezelfde regel staan (zie rows.ts).
// Getest op echte bonnen van ALDI, Lidl, Kruidvat, Albert Heijn en C1000 (zie tests/).

import { parseEuro } from './money.ts';

export type Item = {
  id: string;
  name: string;
  qty: number;
  /** Totaalprijs van de regel in centen (dus qty x stukprijs) */
  price: number;
};

export type ParsedReceipt = {
  items: Item[];
  /** Totaal zoals op de bon staat, als we het konden vinden */
  total: number | null;
  /** Naam van de zaak (gok: eerste regel met letters) */
  merchant: string | null;
};

const MONEY = String.raw`(?<![\d.,])-?\s?€?\s?\d{1,5} ?[.,] ?\d{2}\s?-?`;
// Prijs aan het eind, eventueel gevolgd door een btw-code (A, B, 21) of markering (*, ×, x, #).
const PRICE_AT_END = new RegExp(String.raw`(${MONEY})\s*(?:EUR|[A-Z]{1,2}|\d{1,2}|[*×xX#])?\s*$`);
const PRICE_AT_END_STRICT = new RegExp(String.raw`\s(${MONEY})\s*$`);
const QTY_PREFIX = /^(\d{1,2})\s*[xX×]?\s+(?=\D)/;
const QTY_TIMES_PRICE = /\b(\d{1,2})\s*[xX×@]\s*€?\s?(\d{1,4}[.,]\d{2})\b/;
/** Een regel met alleen "6 X 0,81" of "4x0,21": aantal en stukprijs bij het artikel erboven of eronder. */
const QTY_ONLY_LINE = /^(\d{1,2})\s*[xX×]\s*€?\s?(\d{1,4}[.,]\d{2})\s*(?:EUR)?$/;
const WEIGHT_LINE = /\d+[.,]\d+\s*kg\s*[xX×]/i;

const TOTAL_WORDS = /\b(totaal|total|te\s*be\S{0,2}talen|bedrag|som|summe|gesamt|zu zahlen)\b/i;
const SUBTOTAL_WORDS = /\b(sub\s?totaal|subtotal)\b/i;
/** Na deze woorden komt alleen nog betaal- en btw-informatie. */
const END_WORDS =
  /\b(k|c)ontant|\bcash\b|wisselgeld|\bpin(nen)?\b|bankpas|betaald|maestro|v ?pay|visa|mastercard|\bbtw\b|btw-|\bvat\b|\bmwst\b|\btva\b|\bbar gegeben\b|\bgegeben\b/i;
const SKIP_WORDS =
  /\b(afronding|incl|excl|tarief|tafel|bon ?nr|bonnr|kassa|datum|tijd|tel|kvk|www|bedankt|tot ziens|waarvan|persoonlijke bonus|uw voordeel|voordeel|aantal art|bonus ?nr|airmiles|spaarpunten|zegels gespaard|omschrijving)\b/i;
const DISCOUNT_WORDS = /\b(korting|discount)\b/i;

let counter = 0;
export function newId(): string {
  counter += 1;
  return `i${Date.now().toString(36)}${counter}`;
}

function cents(raw: string): number | null {
  return parseEuro(raw.replace(/[€\s]/g, ''));
}

export function parseReceipt(text: string): ParsedReceipt {
  const lines = text
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/\s+/g, ' ')
        .trim()
        // OCR leest "1x" vaak als "Ix", "lx" of "Ux".
        .replace(/^[IilU|!]\s?[xX]\s/, '1x '),
    )
    .filter(Boolean);

  const items: Item[] = [];
  let total: number | null = null;
  let subtotal: { price: number; after: number } | null = null;
  let paid: number | null = null;
  let ended = false;
  let merchant: string | null = null;
  let pendingQty: { qty: number; unit: number } | null = null;

  const applyQty = (item: Item, q: { qty: number; unit: number }) => {
    if (q.qty > 1 && q.qty * q.unit === item.price) {
      item.qty = q.qty;
      return true;
    }
    return false;
  };

  for (const line of lines) {
    if (!merchant && /[a-zA-Z]{3,}/.test(line) && !PRICE_AT_END.test(line)) merchant = line;

    const qo = line.match(QTY_ONLY_LINE);
    if (qo) {
      const q = { qty: parseInt(qo[1], 10), unit: cents(qo[2]) ?? 0 };
      const prev = items[items.length - 1];
      if (!(prev && prev.qty === 1 && applyQty(prev, q))) pendingQty = q;
      continue;
    }
    if (WEIGHT_LINE.test(line)) continue;

    const pm = line.match(PRICE_AT_END);
    if (!pm) {
      if (items.length > 0 && END_WORDS.test(line) && !/\d/.test(line)) ended = true;
      continue;
    }
    // Twee kolommen naast elkaar (bv. voorgedrukt formulier + kassastrook): begin bij "1x ...".
    let body = line;
    const mid = [...line.matchAll(/(?:^|\s)(\d{1,2}\s?[xX×]\s+)(?=[A-Za-zÀ-ÿ])/g)].pop();
    if (mid && mid.index! > 0) body = line.slice(mid.index! + 1);
    const bm = body === line ? pm : body.match(PRICE_AT_END);
    if (!bm) continue;
    let price = cents(bm[1]);
    if (price === null) continue;
    let name = body.slice(0, bm.index).trim();

    // Na de betaal-/btw-regels zoeken we alleen nog een totaal (Duitse bonnen zetten "Summe" na de MwSt).
    if (ended) {
      if (total === null && TOTAL_WORDS.test(name) && !SUBTOTAL_WORDS.test(name)) total = price;
      continue;
    }

    if (SUBTOTAL_WORDS.test(name)) {
      if (subtotal === null && items.length > 0) subtotal = { price, after: items.length };
      continue;
    }
    if (END_WORDS.test(name)) {
      if (items.length > 0) {
        if (/\b(cash|pin|bankpas|maestro|visa|mastercard)\b/i.test(name)) paid = price;
        ended = true;
      }
      continue;
    }
    if (TOTAL_WORDS.test(name)) {
      if (total === null) total = price;
      if (items.length > 0) ended = true;
      continue;
    }
    if (SKIP_WORDS.test(name)) continue;

    // Onleesbare totaalregel ("btaa); 55,50"): bedrag is precies de som van alle artikelen.
    if (
      total === null &&
      items.length >= 3 &&
      price === sumItems(items) &&
      !name.split(/\s+/).some((w) => /^[a-zA-ZÀ-ÿ]{5,}$/.test(w) && !/ta+l/i.test(w))
    ) {
      total = price;
      ended = true;
      continue;
    }

    let qty = 1;
    name = name.replace(/(\s+[({€\[|])+$/, '');

    // Twee prijzen aan het eind: stukprijs en regeltotaal ("Cola 2 2,50 5,00" of "3KARAKTER 0,65 1,95").
    const second = name.match(PRICE_AT_END_STRICT);
    if (second) {
      const unit = cents(second[1]);
      name = name.slice(0, second.index).trim();
      if (unit && unit > 0 && price % unit === 0 && price / unit >= 1 && price / unit <= 50) {
        qty = price / unit;
        // Het aantal staat vooraan: "1 0,4 Schorle 3,60 3,60" of "3x SOFT 2,10 6,30".
        name = name.replace(new RegExp(qty > 1 ? `^${qty}\\s*[xX×]?\\s*(?=\\D)` : '^1\\s*[xX×]?\\s+'), '');
      }
    }

    // "2 x 3,90" in de naam: alleen als aantal x stukprijs ook echt het regeltotaal is.
    const qtp = name.match(QTY_TIMES_PRICE);
    if (qtp) {
      const n = parseInt(qtp[1], 10);
      const unit = cents(qtp[2]);
      if (unit !== null && n * unit === price) {
        qty = n;
        name = name.replace(QTY_TIMES_PRICE, '').trim();
      }
    }
    const qp = name.match(QTY_PREFIX);
    if (qp) {
      const n = parseInt(qp[1], 10);
      if (qty === 1) qty = n;
      name = name.slice(qp[0].length).trim();
    }

    // Losse tekens die OCR van het €-teken maakt: "Rode wijn { 5,95" of "klein 6 6 50 6".
    name = name.replace(/(\s+([({€\[|]|\d{1,2}))+$/, '');
    name = name.replace(/^[^a-zA-Z0-9À-ÿ]+|[^a-zA-Z0-9À-ÿ)%]+$/g, '').trim();
    if (!/[a-zA-ZÀ-ÿ]{2,}/.test(name)) continue;
    if (price === 0) continue;
    if (qty < 1 || qty > 50) qty = 1;

    if (DISCOUNT_WORDS.test(name) && price > 0) price = -price;
    const item: Item = { id: newId(), name, qty, price };
    if (pendingQty) {
      applyQty(item, pendingQty);
      pendingQty = null;
    }
    items.push(item);
  }

  // Geen totaalregel gevonden (bv. alleen SUBTOTAAL en dan CONTANT): gebruik het subtotaal.
  const sub = subtotal && subtotal.after === items.length ? subtotal.price : null;
  return { items, total: total ?? sub ?? paid, merchant };
}

export function sumItems(items: Item[]): number {
  return items.reduce((s, i) => s + i.price, 0);
}
