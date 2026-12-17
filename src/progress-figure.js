/* Today's progress figure (v1.3.1): concentric circles, inside to outside,
   in the order of the colours the Prophet ﷺ is reported to have loved:
     1. Fard        — WHITE centre: a thin 5-segment ring that becomes a solid
                      white disc after the fifth Fard (ivory + neutral outline
                      on light themes).
     2. Sunnah      — GREEN ring (Sunnah mu’akkadah tied to the Fard).
     3. Nafl        — BLACK ring (Nafl tied to the Fard; faint light edge on
                      dark themes).
     4. Voluntary   — RED-AND-BLACK STRIPED ring (the striped Yemeni Hillah),
                      standalone voluntary prayers. Never solid red.
     5. Seasonal    — SAFFRON ring, outermost, only on days that have
                      date-specific prayers (Tarawih, Eid prayer). The whole
                      figure is scaled so its diameter stays the same.
   Every ring fills clockwise from 12 o'clock, one segment per item in
   prayer-time order, so an angle always means the same prayer. Unfinished
   segments are faded tracks; a ring closes (one solid circle) only when all
   of its segments are done. Pure helpers, no DOM, so the rules are testable.
   v4.6.5: each layer is a five-pointed star, nested the way the rings were nested.
   A tip points at 12 o'clock. Segments still run clockwise from there, one per
   item, from one point of the star to the next. A finished layer is one closed star.
   v5.5.5: the four layers (five when a date-specific prayer is present) are
   similar stars that share an edge. There is no radial gap and no round join.
   The centre of a finished Fard star is the same blue as the Fard band.
   v5.6.0: the painted colour of each layer is that prayer's colour
   (blue Fard, green Sunnah, yellow Nafl, solid red Voluntary, saffron seasonal).
   v5.7.0: the star is gone. The layered ring is back: one ring per layer, inside to
   outside, each split into blocks with the same clear gap (parallel edges, so the gap
   is as wide at the inner edge as at the outer). A finished block is a solid filled
   shape in its prayer colour; an unfinished block is an empty slot with a neutral
   hairline outline, no fill and no tint. Date-specific prayers are red like every
   other voluntary prayer. A full layer is one annulus, so it has no seam. */

export const LAYER_COLORS = Object.freeze({
  fard: '#F7F4EC',
  fardOutline: '#BDB6A6',
  sunnah: '#1E8E5A',
  nafl: '#141414',
  hillahRed: '#B3122E',
  hillahDark: '#141414',
  seasonal: '#E8A33D'
});

export const LAYER_ORDER = Object.freeze(['fard', 'sunnah', 'nafl', 'voluntary', 'seasonal']);

export const VIEWBOX = 300;
export const CENTER = 150;
/** Outer edge of the outermost ring; constant whether 4 or 5 rings are drawn. */
export const OUTER_EDGE = 137;

// Base proportions (300 viewBox) from the approved mock-up: radii 72/89/108/129,
// even ~6–7 unit gaps, strokes 10–16. The saffron ring sits one gap further out.
const BASE_RINGS = Object.freeze({
  fard: { r: 72, w: 10 },
  sunnah: { r: 89, w: 12 },
  nafl: { r: 108, w: 12 },
  voluntary: { r: 129, w: 16 },
  seasonal: { r: 151, w: 12 }
});
const BASE_DISC = 77;     // solid white Fard disc radius (outer edge of the Fard ring)
const BASE_TEXT = 42;     // 23:1 verse font size inside the disc
const SEGMENT_GAP = 7;    // visible gap between segments, in viewBox units

/** Ring geometry. With a seasonal ring every radius/stroke is scaled so the
 *  outer edge stays at OUTER_EDGE. */
export function figureLayout(hasSeasonal = false) {
  const layers = hasSeasonal ? LAYER_ORDER : LAYER_ORDER.slice(0, 4);
  const outer = layers[layers.length - 1];
  const rawEdge = BASE_RINGS[outer].r + BASE_RINGS[outer].w / 2;
  const scale = OUTER_EDGE / rawEdge;
  const rings = {};
  for (const layer of layers) rings[layer] = { r: BASE_RINGS[layer].r * scale, w: BASE_RINGS[layer].w * scale };
  return { layers, scale, rings, discRadius: BASE_DISC * scale, textSize: BASE_TEXT * scale };
}

/** Clear space between two neighbouring rings (inner edge of the outer minus
 *  outer edge of the inner), in viewBox units. */
export function ringGaps(layout = figureLayout(false)) {
  const gaps = [];
  for (let i = 1; i < layout.layers.length; i++) {
    const inner = layout.rings[layout.layers[i - 1]];
    const outer = layout.rings[layout.layers[i]];
    gaps.push((outer.r - outer.w / 2) - (inner.r + inner.w / 2));
  }
  return gaps;
}

/**
 * (Before v3.0.7; kept for compatibility, no longer used by figureSvg.)
 * Segments for one ring, using pathLength 100 and round caps. The dash length
 * leaves room for both round caps plus a visible gap, so a ring can never look
 * closed before its last item (the v1.2.x early-closing artefact). When every
 * item is done the ring is drawn as one closed circle instead (no seams).
 */
export function arcSegments(flags, r, w, gap = SEGMENT_GAP) {
  const list = Array.isArray(flags) ? flags.map(Boolean) : [];
  const count = list.length;
  const done = list.filter(Boolean).length;
  const complete = count > 0 && done === count;
  const circumference = 2 * Math.PI * r;
  if (!count) return { count, done, complete: false, gapUnits: 0, segments: [] };
  const step = 100 / count;
  const capUnits = (w / 2) / circumference * 100;
  const gapUnits = Math.min(step * 0.6, 2 * capUnits + gap / circumference * 100);
  const length = Math.max(0.01, step - gapUnits);
  const segments = list.map((isDone, index) => ({
    index,
    done: isDone,
    length,
    dasharray: `${length.toFixed(3)} ${(100 - length).toFixed(3)}`,
    // Negative offset moves the dash clockwise; start just after 12 o'clock.
    dashoffset: (-(index * step + gapUnits / 2)).toFixed(3)
  }));
  return { count, done, complete, gapUnits, capUnits, segments };
}

const asLayer = value => ({ done: Math.max(0, Math.floor(Number(value?.done) || 0)), total: Math.max(0, Math.floor(Number(value?.total) || 0)) });

/**
 * Good Job = all five Fard. Great Job / Alhamdulillah = every layer present
 * that day is complete. Sunnah/Nafl layers always exist; the striped voluntary
 * ring needs at least one event (no location = no reward); the saffron ring
 * only counts on days that have date-specific prayers.
 */
export function progressSummary({ fard, sunnah, nafl, voluntary, seasonal } = {}) {
  const L = { fard: asLayer(fard), sunnah: asLayer(sunnah), nafl: asLayer(nafl), voluntary: asLayer(voluntary), seasonal: asLayer(seasonal) };
  const complete = {};
  for (const key of LAYER_ORDER) complete[key] = L[key].total > 0 && L[key].done >= L[key].total;
  const hasSeasonal = L.seasonal.total > 0;
  const fardDisc = L.fard.total === 5 && complete.fard;
  const reward = fardDisc && complete.sunnah && complete.nafl && complete.voluntary && (!hasSeasonal || complete.seasonal);
  return { layers: L, complete, hasSeasonal, fardDisc, good: fardDisc, great: reward, reward };
}

export const REWARD_TEXT = 'قَدْ أَفْلَحَ الْمُؤْمِنُونَ';

/* v3.0.7 F: ring widths in the 300 viewBox (radii unchanged), fixed angular gap between segments. */
export const RING_STROKES = Object.freeze({ fard: 11, sunnah: 11, nafl: 11, voluntary: 13, seasonal: 11 });
export const RING_GAP_DEG = 9;
const ringPoint = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [CENTER + r * Math.cos(a), CENTER + r * Math.sin(a)]; };
const r3 = n => Number(n.toFixed(3));
/** v3.0.7 F: an exact clockwise SVG arc from a0 to a1 degrees (0 = 12 o'clock) on radius r. */
export function ringArc(r, a0, a1) {
  const [x0, y0] = ringPoint(r, a0), [x1, y1] = ringPoint(r, a1);
  return `M${r3(x0)} ${r3(y0)}A${r3(r)} ${r3(r)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${r3(x1)} ${r3(y1)}`;
}
/** v3.0.7 F: segment angles for a ring of `count` items, each followed by the same 9° gap, starting just after 12 o'clock. */
export function ringSegmentAngles(count, gapDeg = RING_GAP_DEG) {
  if (!(count > 0)) return [];
  const step = 360 / count;
  return Array.from({ length: count }, (_, i) => ({ index: i, a0: i * step + gapDeg / 2, a1: (i + 1) * step - gapDeg / 2 }));
}

/* v5.7.0 ring geometry. The ring fills the same square the star filled: the outer
   edge of the outermost layer sits on RING_OUTER (the star's outer tip radius). */
export const RING_OUTER = 146;
/** Clear gap between two blocks of one ring, in viewBox units before scaling. Same for every ring. */
export const RING_GAP_UNITS = 14;
const RING_BASE = Object.freeze({ fard: 72, sunnah: 89, nafl: 108, voluntary: 129, seasonal: 151 });
const RING_DISC = 77;
/** Radius and width of each drawn ring, scaled so the outer edge is RING_OUTER with four or five layers. */
export function ringLayout(hasSeasonal = false) {
  const layers = hasSeasonal ? LAYER_ORDER : LAYER_ORDER.slice(0, 4);
  const last = layers[layers.length - 1];
  const scale = RING_OUTER / (RING_BASE[last] + RING_STROKES[last] / 2);
  const rings = {};
  for (const layer of layers) {
    const r = RING_BASE[layer] * scale, w = RING_STROKES[layer] * scale;
    rings[layer] = { r, w, inner: r - w / 2, outer: r + w / 2 };
  }
  return { layers, scale, rings, gap: RING_GAP_UNITS * scale, discRadius: RING_DISC * scale, textSize: 42 * scale };
}
const ptAt = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return `${r3(CENTER + r * Math.cos(a))} ${r3(CENTER + r * Math.sin(a))}`; };
const asinDeg = x => Math.asin(Math.min(1, Math.max(-1, x))) * 180 / Math.PI;
/** A full ring (annulus) as one evenodd path: no start or end, so no seam. */
export function ringAnnulusPath(inner, outer) {
  const loop = r => `M${r3(CENTER + r)} ${CENTER}A${r3(r)} ${r3(r)} 0 1 1 ${r3(CENTER - r)} ${CENTER}A${r3(r)} ${r3(r)} 0 1 1 ${r3(CENTER + r)} ${CENTER}Z`;
  return loop(outer) + loop(Math.max(0, inner));
}
/** Block `index` of `count` on a ring, as a closed filled shape. Its two ends are parallel
    to the block boundary and gap/2 away from it, so the clear gap is the same width
    across the whole ring. Block 0 starts at 12 o'clock and the blocks run clockwise. */
export function ringBlockPath(inner, outer, index, count, gap) {
  const step = 360 / count;
  const b0 = index * step, b1 = (index + 1) * step;
  const d = gap / 2;
  const o0 = b0 + asinDeg(d / outer), o1 = b1 - asinDeg(d / outer);
  const i0 = b0 + asinDeg(d / inner), i1 = b1 - asinDeg(d / inner);
  const big = (x0, x1) => (x1 - x0 > 180 ? 1 : 0);
  return `M${ptAt(outer, o0)}A${r3(outer)} ${r3(outer)} 0 ${big(o0, o1)} 1 ${ptAt(outer, o1)}`
    + `L${ptAt(inner, i1)}A${r3(inner)} ${r3(inner)} 0 ${big(i0, i1)} 0 ${ptAt(inner, i0)}Z`;
}

/**
 * Build the SVG markup for the figure (v5.7.0 layered ring).
 * The `sweep`, `closing` and `rewardFade` options are accepted for compatibility and animate nothing.
 * @param {object} flagsByLayer {fard:boolean[], sunnah:[], nafl:[], voluntary:[], seasonal:[]}
 * @param {object} options {mini, showVerse}
 */
export function figureSvg(flagsByLayer = {}, options = {}) {
  const { mini = false, showVerse = true } = options;
  const flags = key => (Array.isArray(flagsByLayer[key]) ? flagsByLayer[key] : []);
  const hasSeasonal = flags('seasonal').length > 0;
  const layout = ringLayout(hasSeasonal);
  const count = key => ({ done: flags(key).filter(Boolean).length, total: flags(key).length });
  const summary = progressSummary({ fard: count('fard'), sunnah: count('sunnah'), nafl: count('nafl'), voluntary: count('voluntary'), seasonal: count('seasonal') });
  const c = CENTER;
  const f = n => Number(n.toFixed(2));
  const parts = [];
  const piece = (cls, d) => `<path class="${cls}" d="${d}" fill-rule="evenodd"/>`;
  for (const layer of layout.layers) {
    const { inner, outer } = layout.rings[layer];
    if (layer === 'fard' && summary.fardDisc) {
      parts.push(`<circle class="pf-disc" cx="${c}" cy="${c}" r="${f(layout.discRadius)}"/>`);
      continue;
    }
    const list = flags(layer).map(Boolean);
    if (!list.length) { parts.push(piece(`pf-track ${layer}`, ringAnnulusPath(inner, outer))); continue; }
    if (list.every(Boolean)) {
      parts.push(`<g class="pf-ring ${layer} closed" data-layer="${layer}">${piece(`pf-seg ${layer} done`, ringAnnulusPath(inner, outer))}</g>`);
      continue;
    }
    const done = list.filter(Boolean).length;
    const bits = list.map((isDone, index) => piece(
      isDone ? `pf-seg ${layer} done` : `pf-track ${layer}`,
      ringBlockPath(inner, outer, index, list.length, layout.gap)
    )).join('');
    parts.push(`<g class="pf-ring ${layer}" data-layer="${layer}" data-done="${done}" data-total="${list.length}">${bits}</g>`);
  }
  if (!mini && summary.fardDisc && showVerse) {
    const rewardSize = Math.min(layout.textSize, 16.5 * layout.scale);
    parts.push(`<text class="pf-reward" x="${c}" y="${c}" fill="#1E8E5A" font-size="${f(rewardSize)}" text-anchor="middle" dominant-baseline="central" xml:lang="ar" direction="rtl">${REWARD_TEXT}</text>`);
  }
  const cls = `pf pf-v307 pf-ring-v570${mini ? ' pf-mini' : ''}${summary.fardDisc ? ' fard-disc' : ''}${summary.fardDisc && showVerse ? ' rewarded' : ''}${hasSeasonal ? ' has-seasonal' : ''}`;
  return `<svg class="${cls}" viewBox="0 0 ${VIEWBOX} ${VIEWBOX}" aria-hidden="true" focusable="false" shape-rendering="geometricPrecision">${parts.join('')}</svg>`;
}

/** v3.0.7 F: the figure is rebuilt only when the day or a ring's ticks change (or the verse/seasonal state does). */
export function figureKey(day, flagsByLayer = {}, options = {}) {
  const bits = LAYER_ORDER.map(layer => (Array.isArray(flagsByLayer[layer]) ? flagsByLayer[layer].map(v => (v ? 1 : 0)).join('') : '-'));
  return `${day}|${bits.join('/')}|${options.showVerse ? 1 : 0}`;
}

/** Which segments just turned on / which rings just closed between two renders. */
export function figureChanges(before = {}, after = {}) {
  const sweep = new Set();
  const closing = new Set();
  for (const layer of LAYER_ORDER) {
    const a = Array.isArray(before[layer]) ? before[layer] : [];
    const b = Array.isArray(after[layer]) ? after[layer] : [];
    b.forEach((done, index) => { if (done && !a[index]) sweep.add(`${layer}:${index}`); });
    const wasComplete = a.length > 0 && a.length === b.length && a.every(Boolean);
    if (b.length && b.every(Boolean) && !wasComplete) closing.add(layer);
  }
  return { sweep, closing };
}
