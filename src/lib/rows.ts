// ML Kit levert tekstblokken, niet per bonregel. Op een bon staat de naam links en de prijs
// rechts, vaak in aparte blokken. We leggen alle regels op volgorde van hoogte en plakken
// regels die op dezelfde hoogte staan aan elkaar.
//
// Een bon ligt op een foto bijna nooit recht. Daarom meten we eerst de scheefstand van de
// tekstregels (via de hoekpunten die ML Kit geeft) en draaien we alle posities terug, zodat
// "rechts naast elkaar" ook op een scheve of gekantelde foto klopt.

export type Point = { x: number; y: number };
export type OcrLine = {
  text: string;
  top: number;
  left: number;
  height: number;
  /** Hoekpunten met de klok mee vanaf linksboven (zoals ML Kit cornerPoints) */
  corners?: readonly Point[];
};

type Placed = { text: string; cx: number; cy: number; x0: number; h: number };

function lineAngle(c: readonly Point[]): { angle: number; width: number } {
  const dx = c[1].x - c[0].x;
  const dy = c[1].y - c[0].y;
  return { angle: Math.atan2(dy, dx), width: Math.hypot(dx, dy) };
}

/** Gewogen mediaan van de hoek van alle regels: robuust tegen een paar rare regels. */
export function skewAngle(lines: OcrLine[]): number {
  const a = lines
    .filter((l) => l.corners && l.corners.length === 4)
    .map((l) => lineAngle(l.corners!))
    .filter((x) => x.width > 0)
    .sort((p, q) => p.angle - q.angle);
  if (!a.length) return 0;
  const total = a.reduce((s, x) => s + x.width, 0);
  let acc = 0;
  for (const x of a) {
    acc += x.width;
    if (acc >= total / 2) return x.angle;
  }
  return 0;
}

function place(lines: OcrLine[]): Placed[] {
  const angle = skewAngle(lines);
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  const rot = (p: Point): Point => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos });

  return lines.map((l) => {
    if (l.corners && l.corners.length === 4) {
      const r = l.corners.map(rot);
      const cx = r.reduce((s, p) => s + p.x, 0) / 4;
      const cy = r.reduce((s, p) => s + p.y, 0) / 4;
      const h = (Math.hypot(r[3].x - r[0].x, r[3].y - r[0].y) + Math.hypot(r[2].x - r[1].x, r[2].y - r[1].y)) / 2;
      return { text: l.text, cx, cy, x0: Math.min(r[0].x, r[3].x), h: h || l.height };
    }
    const c = rot({ x: l.left, y: l.top + l.height / 2 });
    return { text: l.text, cx: c.x, cy: c.y, x0: c.x, h: l.height };
  });
}

export function linesToRows(lines: OcrLine[]): string[] {
  const placed = place(lines).sort((a, b) => a.cy - b.cy);
  const rows: { cy: number; h: number; parts: Placed[] }[] = [];

  for (const p of placed) {
    // Zoek de rij waarvan het midden het dichtst bij ligt, binnen ruim een halve regelhoogte.
    let best: (typeof rows)[number] | null = null;
    let bestD = Infinity;
    for (const r of rows.slice(-6)) {
      const d = Math.abs(r.cy - p.cy);
      if (d < Math.min(r.h, p.h) * 0.6 && d < bestD) {
        best = r;
        bestD = d;
      }
    }
    if (best) {
      best.parts.push(p);
      best.cy = best.parts.reduce((s, q) => s + q.cy, 0) / best.parts.length;
    } else {
      rows.push({ cy: p.cy, h: p.h, parts: [p] });
    }
  }

  return rows.map((r) =>
    r.parts
      .sort((a, b) => a.x0 - b.x0)
      .map((p) => p.text)
      .join(' '),
  );
}
