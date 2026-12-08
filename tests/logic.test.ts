import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReceipt, sumItems } from '../src/lib/parseReceipt.ts';
import { computeShares } from '../src/lib/split.ts';
import { linesToRows } from '../src/lib/rows.ts';
import { buildRequestMessage, bunqMeLink, emptySettings } from '../src/lib/payment.ts';
import { formatEuro, parseEuro } from '../src/lib/money.ts';

const cafe = `Café De Gouden Leeuw
Markt 12, Eindhoven
Tafel 7
2 x Hertog Jan 0,5 7,80
Jupiler 3,50
1 Nacho's grande 9,50
3x Bitterballen 8 st 26,25
Cola zero 3,10
Subtotaal 50,15
TOTAAL 50,15
BTW 9% 4,14
PIN 50,15
Bedankt en tot ziens`;

test('café-bon', () => {
  const r = parseReceipt(cafe);
  assert.equal(r.merchant, 'Café De Gouden Leeuw');
  assert.equal(r.total, 5015);
  assert.deepEqual(
    r.items.map((i) => [i.name, i.qty, i.price]),
    [
      ['Hertog Jan 0,5', 2, 780],
      ['Jupiler', 1, 350],
      ["Nacho's grande", 1, 950],
      ['Bitterballen 8 st', 3, 2625],
      ['Cola zero', 1, 310],
    ],
  );
  assert.equal(sumItems(r.items), 5015);
});

const supermarkt = `ALBERT HEIJN
OMSCHRIJVING BEDRAG
BONUSKAART xx1234
2 COCA COLA 1,5L 2,29 4,58
CHIPS PAPRIKA 1,49 B
BONUS CHIPS 0,50-
STATIEGELD 0,30
SUBTOTAAL 5,87
TOTAAL 5,87
BETAALD MET PINNEN 5,87`;

test('supermarktbon met korting en btw-code', () => {
  const r = parseReceipt(supermarkt);
  assert.equal(r.total, 587);
  assert.deepEqual(
    r.items.map((i) => [i.name, i.qty, i.price]),
    [
      ['COCA COLA 1,5L', 2, 458],
      ['CHIPS PAPRIKA', 1, 149],
      ['BONUS CHIPS', 1, -50],
      ['STATIEGELD', 1, 30],
    ],
  );
  assert.equal(sumItems(r.items), 587);
});

test('regels samenvoegen op hoogte', () => {
  const rows = linesToRows([
    { text: '7,80', top: 100, left: 300, height: 20 },
    { text: 'Hertog Jan', top: 102, left: 10, height: 20 },
    { text: 'Jupiler', top: 130, left: 10, height: 20 },
    { text: '3,50', top: 128, left: 300, height: 20 },
  ]);
  assert.deepEqual(rows, ['Hertog Jan 7,80', 'Jupiler 3,50']);
});

test('verdelen klopt tot op de cent', () => {
  const items = [
    { id: 'a', name: 'Pizza', qty: 1, price: 1000 },
    { id: 'b', name: 'Korting', qty: 1, price: -100 },
    { id: 'c', name: 'Bier', qty: 1, price: 350 },
  ];
  const people = [
    { id: 'p1', name: 'Coen' },
    { id: 'p2', name: 'Sanne' },
    { id: 'p3', name: 'Mo' },
  ];
  const s = computeShares(items, people, { a: ['p1', 'p2', 'p3'], b: ['p1', 'p2', 'p3'], c: ['p2'] });
  assert.deepEqual(s.map((x) => x.amount), [300, 650, 300]);
  assert.equal(s.reduce((t, x) => t + x.amount, 0), 1250);
});

test('bedragen', () => {
  assert.equal(parseEuro('12,5'), 1250);
  assert.equal(parseEuro('0,50-'), -50);
  assert.equal(parseEuro('€ 3.10'), 310);
  assert.equal(formatEuro(123456), '€1.234,56');
  assert.equal(formatEuro(-50), '-€0,50');
});

test('betaalbericht', () => {
  assert.equal(bunqMeLink('coen', 1240, 'Bon Café X'), 'https://bunq.me/coen/12.40/Bon%20Caf%C3%A9%20X');
  const msg = buildRequestMessage({
    personName: 'Sanne',
    share: { personId: 'p', amount: 1240, items: [{ name: 'Bier', amount: 350 }, { name: 'Nachos', amount: 890 }] },
    merchant: 'Café X',
    settings: { ...emptySettings, myName: 'Coen', iban: 'nl91 abna 0417 1643 00' },
  });
  assert.match(msg, /€12,40/);
  assert.match(msg, /NL91ABNA0417164300/);
});

// Echte bonfoto's (Wikimedia Commons, CC BY-SA), door een OCR-engine gehaald. De OCR-uitvoer
// staat in tests/fixtures; zo testen we regels samenvoegen + bon lezen samen.
import { readFileSync } from 'node:fs';
const real = (n: string) => {
  const lines = JSON.parse(readFileSync(new URL(`./fixtures/${n}.ocr.json`, import.meta.url), 'utf8'));
  return parseReceipt(linesToRows(lines).join('\n'));
};

test('echte bon ALDI: 44 regels, som = totaal', () => {
  const r = real('aldi');
  assert.equal(r.total, 5259);
  assert.equal(sumItems(r.items), 5259);
  assert.ok(r.items.some((i) => i.name.startsWith('CASSIS') && i.qty === 6 && i.price === 486));
  assert.ok(r.items.some((i) => i.name.startsWith('EMBALLAGE') && i.price === -200));
});

test('echte bon Lidl (foto stond op zijn kop): som = totaal', () => {
  const r = real('lidl');
  assert.equal(r.total, 3737);
  assert.equal(sumItems(r.items), 3737);
  assert.ok(r.items.some((i) => i.name === 'Cola 6x0,51' && i.qty === 1 && i.price === 192));
  assert.ok(r.items.some((i) => i.name.startsWith('Schnittbroodje') && i.qty === 4));
});

test('echte bon Kruidvat: stopt bij contant, afronding telt niet mee', () => {
  const r = real('kruidvat');
  assert.deepEqual(r.items.map((i) => [i.name, i.price]), [['STIKBALLS EENHOORN', 299]]);
  assert.equal(r.total, 299);
});

test('echte bon Albert Heijn: zegels na subtotaal tellen mee', () => {
  const r = real('ah');
  assert.deepEqual(r.items.map((i) => [i.name, i.price]), [['LOTTO', 200], ['EURO JACKPOT', 200], ['ZEGELS', 40]]);
});

test('echte bon C1000, scheef gefotografeerd: bijna alles', () => {
  const r = real('c1000');
  assert.equal(r.total, 1281);
  assert.ok(r.items.length >= 8);
  assert.ok(r.items.some((i) => i.name === 'KARAKTER6X30' && i.qty === 3 && i.price === 195));
  assert.ok(Math.abs(sumItems(r.items) - 1281) <= 30);
});

test('echte horecabon Eetcafé Prins Hendrik Venlo (foto uit L1-nieuwsartikel): 8 regels, som = totaal', () => {
  const r = real('prinshendrik');
  assert.equal(r.items.length, 8);
  assert.equal(r.total, 5550);
  assert.equal(sumItems(r.items), 5550);
  assert.ok(r.items.some((i) => i.name.startsWith('La Trappe Blond') && i.price === 575));
});

test('echte horecabon MacSweeneys Brussel (formulier en kassastrook naast elkaar)', () => {
  const r = real('macsweeneys');
  assert.deepEqual(
    r.items.map((i) => [i.name, i.qty, i.price]),
    [['CHICKEN BURGER', 1, 950], ['SALMON', 1, 1075], ['CORDON BLEU', 1, 1095], ['SOFT', 3, 630]],
  );
  assert.equal(r.total, 3750);
});

test('echte horecabon Augustiner München: Summe na MwSt', () => {
  const r = real('augustiner');
  assert.deepEqual(r.items.map((i) => [i.name, i.price]), [['0,4 Schorle', 360], ['T-RINDERSTEAK', 1990]]);
  assert.equal(r.total, 2350);
});

import { addExtra } from '../src/lib/split.ts';
test('fooi naar rato verdelen, som klopt', () => {
  const shares = [
    { personId: 'a', amount: 3000, items: [] },
    { personId: 'b', amount: 1500, items: [] },
    { personId: 'c', amount: 1050, items: [] },
  ];
  const out = addExtra(shares, 450);
  assert.equal(out.reduce((s, x) => s + x.amount, 0), 5550 + 450);
  assert.deepEqual(out.map((x) => x.extra), [243, 122, 85]);
});
