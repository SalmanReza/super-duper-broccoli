/* v4.3.0 clock face: prayer ring outermost, then hour, then minute, then second.
   Hour and minute fill from 12 o'clock. The second mark is only a moving dot, the same idea as the
   tip on the other two rings, with no trail. Marks at 12, 3, 6 and 9 (no numerals).
   The rolling 12-hour prayer ring is unchanged. Colours come from CSS variables (--rc-*). */

export const RC = Object.freeze({
  C: 500, RIM: 482, FACE: 462, TICK: 446,
  RP: 418, RW: 14,
  RINGS: Object.freeze({ hour: 374, minute: 338, second: 302 }), RING_W: 16,
  WINDOW_H: 12, FADE_H: 0.4
});

const HOUR = 3600000;
const f1 = v => v.toFixed(1);

export function polar(r, deg, c = RC.C) {
  const a = (deg * Math.PI) / 180;
  return { x: c + r * Math.sin(a), y: c - r * Math.cos(a) };
}

/** Clockwise arc from angle a0 to a1 (degrees from 12 o'clock); a1 may exceed 360. */
export function arcPath(r, a0, a1) {
  const sweep = a1 - a0;
  if (!(sweep > 0.05)) return '';
  if (sweep >= 359.95) { // a full circle as two halves
    const p = polar(r, a0), q = polar(r, a0 + 180);
    return `M${f1(p.x)} ${f1(p.y)}A${r} ${r} 0 1 1 ${f1(q.x)} ${f1(q.y)}A${r} ${r} 0 1 1 ${f1(p.x)} ${f1(p.y)}`;
  }
  const p = polar(r, a0), q = polar(r, a1);
  return `M${f1(p.x)} ${f1(p.y)}A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${f1(q.x)} ${f1(q.y)}`;
}

/** Live angles: each ring fills from 12 o'clock (hour over 12 h, minute over 60 min, second over 60 s). */
export function ringAngles(now) {
  const h = now.getHours() % 12, m = now.getMinutes(), s = now.getSeconds() + now.getMilliseconds() / 1000;
  return { hour: (h + m / 60 + s / 3600) * 30, minute: (m + s / 60) * 6, second: s * 6 };
}

/** 12-hour clock angle of a moment (local time). */
export function clockAngle(date) {
  const d = date instanceof Date ? date : new Date(date);
  return ((d.getHours() % 12) + d.getMinutes() / 60 + d.getSeconds() / 3600) * 30;
}

/** Static face: rim, face, minute ticks, the four marks, the ring tracks. */
export function dialMarkup() {
  const { C, RIM, FACE, TICK, RP, RW, RINGS, RING_W } = RC;
  const out = [`<circle class="rc-rim" cx="${C}" cy="${C}" r="${RIM}"/>`, `<circle class="rc-face" cx="${C}" cy="${C}" r="${FACE}"/>`];
  for (let i = 0; i < 60; i++) {
    if (i % 15 === 0) continue;
    const major = i % 5 === 0;
    const a = polar(TICK - (major ? 12 : 5), i * 6), b = polar(TICK + 5, i * 6);
    out.push(`<path class="${major ? 'rc-tick' : 'rc-tick-minor'}" d="M${f1(a.x)} ${f1(a.y)}L${f1(b.x)} ${f1(b.y)}" stroke-width="${major ? 2.6 : 1.3}"/>`);
  }
  for (const [h, ri, ro, w] of [[12, 24, 8, 5.2], [3, 18, 6, 4], [6, 18, 6, 4], [9, 18, 6, 4]]) {
    const ang = (h % 12) * 30;
    const a = polar(TICK - ri, ang), b = polar(TICK + ro, ang);
    out.push(`<path class="rc-mark" data-mark="${h}" d="M${f1(a.x)} ${f1(a.y)}L${f1(b.x)} ${f1(b.y)}" stroke-width="${w}"/>`);
  }
  out.push(`<circle class="rc-track rc-prayer-track" cx="${C}" cy="${C}" r="${RP}" stroke-width="${RW}"/>`);
  for (const key of ['hour', 'minute', 'second']) out.push(`<circle class="rc-track" cx="${C}" cy="${C}" r="${RINGS[key]}" stroke-width="${RING_W}"/>`);
  /* Outer lip, inside the viewBox, the same job as the astrolabe's rim stroke.
     Drawn last so the face cannot cover it. */
  out.push(`<circle class="rc-edge" cx="${C}" cy="${C}" r="${RIM - 9}" fill="none" stroke="var(--rc-edge)" stroke-width="18"/>`);
  return out.join('');
}

/** Markup for the three live rings. Hour and minute fill; the second ring is only its tip dot. */
export function ringsMarkup() {
  return ['hour', 'minute', 'second'].map(key => {
    const tip = key === 'second' ? 7.2 : 11;
    const core = key === 'second' ? 3 : 4.6;
    const width = key === 'second' ? 8 : RC.RING_W;
    const glow = key === 'second' ? '' : ' filter="url(#rcGlow)"';
    const home = polar(RC.RINGS[key], 0);
    const at = `cx="${f1(home.x)}" cy="${f1(home.y)}"`;
    return `<g class="rc-ring rc-${key}" data-ring="${key}"><path class="rc-arc" d="" stroke-width="${width}"/><g class="rc-tip"${glow}><circle class="rc-tip-dot" ${at} r="${tip}"/><circle class="rc-tip-core" ${at} r="${core}"/></g></g>`;
  }).join('');
}

/** Hour and minute fill from 12 o'clock. The second is a dot only: no arc, so a new minute cannot snap. */
export function ringFrame(now) {
  const angles = ringAngles(now);
  const out = {};
  for (const key of ['hour', 'minute', 'second']) {
    const r = RC.RINGS[key];
    const a = angles[key];
    const d = key === 'second' ? '' : arcPath(r, 0, a);
    out[key] = { angle: a, d, tip: polar(r, a) };
  }
  return out;
}

export function defsMarkup() {
  return '<filter id="rcGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
}

/* ---------- rolling 12-hour prayer ring ---------- */

const PRIORITY = { next: 0, fard: 1, forbidden: 2, voluntary: 3 };

/**
 * ctx: { now: Date, events: [{ key, kind: 'fard'|'voluntary', start: Date }], forbidden: [{ key, start, end }],
 *        sun: [{ rise: Date, set: Date }] (daylight spans covering the window), nextKey, names: key → label }
 * Returns { seam, segments: [{ d, kind, opacity }], red: [{ d, key, opacity }], dots: [...] }.
 * A dot is { id, key, kind, at, angle, x, y, r, opacity, next, label, timeMs }.
 */
export function rollingRing(ctx) {
  const now = ctx.now.getTime();
  const end = now + RC.WINDOW_H * HOUR;
  const fadeFrom = end - RC.FADE_H * HOUR;
  const seam = clockAngle(ctx.now);
  const angleAt = t => seam + ((t - now) / HOUR) * 30; // unwrapped: seam .. seam + 360
  const opacityAt = t => (t <= fadeFrom ? 1 : Math.max(0.06, (end - t) / (RC.FADE_H * HOUR)));
  const isDay = t => (ctx.sun || []).some(s => t >= s.rise.getTime() && t < s.set.getTime());
  const segments = [];
  const step = HOUR / 30; // 2-minute steps
  let t = now;
  let run = null;
  const flush = () => { if (run && run.t1 > run.t0) segments.push({ d: arcPath(RC.RP, angleAt(run.t0), angleAt(run.t1)), kind: run.kind, opacity: run.op }); run = null; };
  while (t < end - 1) {
    const t2 = Math.min(t + step, end);
    const kind = isDay(t) ? 'day' : 'night';
    const op = Math.round(opacityAt(t2) * 20) / 20;
    if (!run || run.kind !== kind || run.op !== op) { flush(); run = { t0: t, t1: t2, kind, op }; } else run.t1 = t2;
    t = t2;
  }
  flush();
  const red = [];
  for (const f of ctx.forbidden || []) {
    const a = Math.max(now, f.start.getTime()), b = Math.min(end, f.end.getTime());
    if (b > a) red.push({ key: f.key, d: arcPath(RC.RP, angleAt(a), angleAt(b)), opacity: opacityAt(b) });
  }
  const dots = [];
  const push = (key, kind, at, open = false) => {
    const ms = at.getTime();
    if (!(ms > now && ms <= end)) return;
    dots.push({ id: `${kind}:${key}`, key, kind, timeMs: ms, angle: angleAt(ms) % 360, opacity: opacityAt(ms), next: key === ctx.nextKey && (ctx.nextKind ? kind === ctx.nextKind : kind === 'fard'), open: !!open, label: (ctx.names && ctx.names[key]) || key });
  };
  for (const e of ctx.events || []) push(e.key, e.kind === 'fard' ? 'fard' : 'voluntary', e.start, !!e.openUntil);
  for (const f of ctx.forbidden || []) push(f.key, 'forbidden', f.start);
  /* Events at the same moment share one dot. The label names every one of them.
     Separate dots (and the old radial offsets) made one instant look like several prayers. */
  dots.sort((a, b) => a.timeMs - b.timeMs || rank(a) - rank(b));
  const merged = [];
  let group = [];
  const place = () => {
    if (!group.length) return;
    group.sort((a, b) => rank(a) - rank(b) || a.timeMs - b.timeMs);
    const head = group[0];
    const dot = {
      id: group.length === 1 ? head.id : group.map(d => d.id).join('+'),
      key: head.key,
      kind: head.kind,
      timeMs: head.timeMs,
      angle: head.angle,
      opacity: Math.min(...group.map(d => d.opacity)),
      next: group.some(d => d.next),
      open: group.some(d => d.open),
      label: group.map(d => d.label).join(' · '),
      members: group.map(d => d.id),
      r: RC.RP
    };
    const p = polar(RC.RP, dot.angle);
    dot.x = p.x;
    dot.y = p.y;
    merged.push(dot);
    group = [];
  };
  for (const d of dots) {
    if (group.length && d.timeMs - group[0].timeMs > 90 * 1000) place();
    group.push(d);
  }
  place();
  return { seam, segments, red, dots: merged };
}
const rank = d => (d.next ? PRIORITY.next : d.open ? 0.5 : PRIORITY[d.kind] ?? 9);

/**
 * Places labels next to their dots without collisions. opts: { measure(text) → width in user units, lineH (units),
 * bounds {x0,y0,x1,y1}, clearR (labels stay outside this radius, i.e. off the time rings) }.
 * Each label is tried just outside its dot along the radius, then a little further out, then nudged around the ring
 * with a short leader. A label that cannot be placed cleanly is left out (its dot keeps a hover title).
 * Returns { placed: [{ id, x, y, anchor, box, leader }], omitted: [id] }.
 */
export function layoutLabels(dots, opts) {
  const { measure, lineH, bounds, clearR = RC.RP + RC.RW / 2 + 4, maxR = null, pockets = null, nudges = null, outs = null } = opts;
  const pad = lineH * 0.18;
  const boxes = [];
  const placed = [], omitted = [];
  const order = [...dots].sort((a, b) => rank(a) - rank(b) || a.timeMs - b.timeMs);
  const C = RC.C;
  const farthest = box => {
    let m = 0;
    for (const x of [box.x0, box.x1]) for (const y of [box.y0, box.y1]) m = Math.max(m, Math.hypot(x - C, y - C));
    return m;
  };
  const free = box => box.x0 >= bounds.x0 && box.x1 <= bounds.x1 && box.y0 >= bounds.y0 && box.y1 <= bounds.y1
    && boxes.every(b => box.x1 + pad <= b.x0 || b.x1 + pad <= box.x0 || box.y1 + pad <= b.y0 || b.y1 + pad <= box.y0)
    && nearest(box) >= clearR
    && (maxR == null || farthest(box) <= maxR);
  const nearest = box => {
    const nx = Math.max(box.x0, Math.min(C, box.x1)), ny = Math.max(box.y0, Math.min(C, box.y1));
    return Math.hypot(nx - C, ny - C);
  };
  // every dot itself is an obstacle for the other labels
  for (const d of dots) boxes.push({ x0: d.x - 12, x1: d.x + 12, y0: d.y - 12, y1: d.y + 12, dot: d.id });
  for (const d of order) {
    const lines = Array.isArray(d.lines) && d.lines.length ? d.lines : (d.label.includes(' · ') ? d.label.split(' · ') : [d.label]);
    const w = Math.max(...lines.map(line => measure(line)));
    const h = lineH * lines.length;
    let done = null;
    outer:
    for (const nudge of (nudges || [0, 6, -6, 12, -12, 18, -18, 26, -26])) {
      for (const out of (outs || [26, 44, 64, 86, 110, 140])) {
        const ang = d.angle + nudge;
        const r = Math.max(d.r, RC.RP) + out;
        const p = polar(r, ang);
        const s = Math.sin((ang * Math.PI) / 180), c = Math.cos((ang * Math.PI) / 180);
        const anchor = s > 0.34 ? 'start' : s < -0.34 ? 'end' : 'middle';
        const x0 = anchor === 'start' ? p.x : anchor === 'end' ? p.x - w : p.x - w / 2;
        const yMid = c > 0.5 ? p.y - h * 0.35 : c < -0.5 ? p.y + h * 0.35 : p.y;
        const box = { x0, x1: x0 + w, y0: yMid - h / 2, y1: yMid + h / 2 };
        const own = boxes.findIndex(b => b.dot === d.id);
        const saved = own >= 0 ? boxes.splice(own, 1)[0] : null;
        const ok = free(box);
        if (saved) boxes.splice(own, 0, saved);
        if (ok) { done = { box, anchor, x: anchor === 'start' ? x0 : anchor === 'end' ? x0 + w : x0 + w / 2, y: box.y0 + lineH / 2, lines, far: out > 26 || nudge !== 0 }; break outer; }
      }
    }
    if (!done && pockets && pockets.length) {
      const gap = lineH * 0.35;
      for (const pocket of pockets) {
        if (!(pocket.x1 - pocket.x0 > w + 2) || !(pocket.y1 - pocket.y0 > h + 2)) continue;
        let yTop = pocket.y0 + 1;
        for (const b of boxes) {
          if (b.dot) continue;
          if (b.x1 <= pocket.x0 || b.x0 >= pocket.x1 || b.y1 <= pocket.y0 || b.y0 >= pocket.y1) continue;
          yTop = Math.max(yTop, b.y1 + gap);
        }
        if (yTop + h > pocket.y1 - 1) continue;
        const xLeft = pocket.x0 + ((pocket.x1 - pocket.x0) - w) / 2;
        const box = { x0: xLeft, x1: xLeft + w, y0: yTop, y1: yTop + h };
        const own = boxes.findIndex(b => b.dot === d.id);
        const saved = own >= 0 ? boxes.splice(own, 1)[0] : null;
        const ok = free(box);
        if (saved) boxes.splice(own, 0, saved);
        if (!ok) continue;
        done = { box, anchor: 'middle', x: xLeft + w / 2, y: yTop + lineH / 2, lines, far: true };
        break;
      }
    }
    /* Inside-the-face placement is only for a caller that still asks for it.
       The clock itself passes outsideOnly, so a name is never drawn on the dial. */
    if (!opts.outsideOnly && !done && d.next && maxR != null) {
      let best = null;
      const angles = [0, 12, -12, 26, -26, 44, -44, 66, -66, 90, -90, 120, -120];
      const radii = [];
      for (let r = Math.min(d.r + 6, maxR - lineH); r >= 40; r -= 16) radii.push(r);
      for (const nudge of angles) {
        const ang = d.angle + nudge;
        const s = Math.sin((ang * Math.PI) / 180);
        const anchor = s > 0.45 ? 'start' : s < -0.45 ? 'end' : 'middle';
        for (const r of radii) {
          const p = polar(r, ang);
          const box = {
            x0: anchor === 'start' ? p.x + 4 : anchor === 'end' ? p.x - w - 4 : p.x - w / 2,
            y0: p.y - h / 2
          };
          box.x1 = box.x0 + w;
          box.y1 = box.y0 + h;
          for (let guard = 0; guard < 10; guard++) {
            const overR = farthest(box) - maxR;
            const overB = Math.max(0, bounds.x0 + 2 - box.x0) + Math.max(0, box.x1 - (bounds.x1 - 2))
              + Math.max(0, bounds.y0 + 2 - box.y0) + Math.max(0, box.y1 - (bounds.y1 - 2));
            if (overR <= 0 && overB <= 0) break;
            const mx = (box.x0 + box.x1) / 2, my = (box.y0 + box.y1) / 2;
            const vx = C - mx, vy = C - my;
            const len = Math.hypot(vx, vy) || 1;
            const step = Math.max(8, overR, overB * 0.5);
            box.x0 += (vx / len) * step; box.x1 += (vx / len) * step;
            box.y0 += (vy / len) * step; box.y1 += (vy / len) * step;
          }
          const over = Math.max(0, farthest(box) - maxR)
            + Math.max(0, bounds.x0 - box.x0) + Math.max(0, box.x1 - bounds.x1)
            + Math.max(0, bounds.y0 - box.y0) + Math.max(0, box.y1 - bounds.y1);
          const mx = (box.x0 + box.x1) / 2, my = (box.y0 + box.y1) / 2;
          const fromDot = Math.hypot(mx - d.x, my - d.y);
          const fromCentre = Math.hypot(mx - C, my - C);
          const cover = fromCentre < RC.RINGS.second ? (RC.RINGS.second - fromCentre) : 0;
          const score = over * 10000 + cover * 8 + fromDot;
          if (!best || score < best.score) best = { score, box: { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1 }, anchor, x: anchor === 'start' ? box.x0 : anchor === 'end' ? box.x1 : mx, y: box.y0 + lineH / 2 };
        }
      }
      if (best) done = { box: best.box, anchor: best.anchor, x: best.x, y: best.y, lines, far: true };
    }
    if (!opts.outsideOnly && !done && d.next) {
      const ang = d.angle;
      const s = Math.sin((ang * Math.PI) / 180);
      const c = Math.cos((ang * Math.PI) / 180);
      const anchor = s > 0.34 ? 'start' : s < -0.34 ? 'end' : 'middle';
      let best = null;
      let r = d.r + 26;
      for (let i = 0; i < 16; i++) {
        const p = polar(Math.max(36, r), ang);
        let x0 = anchor === 'start' ? p.x + 8 : anchor === 'end' ? p.x - w - 8 : p.x - w / 2;
        let y0 = c > 0.5 ? p.y - h - 6 : c < -0.5 ? p.y + 8 : p.y - h / 2;
        const roomW = Math.max(0, bounds.x1 - bounds.x0 - 4);
        const roomH = Math.max(0, bounds.y1 - bounds.y0 - 4);
        x0 = Math.max(bounds.x0 + 2, Math.min(x0, bounds.x1 - Math.min(w, roomW) - 2));
        y0 = Math.max(bounds.y0 + 2, Math.min(y0, bounds.y1 - Math.min(h, roomH) - 2));
        const box = { x0, x1: x0 + w, y0, y1: y0 + h };
        const spill = Math.max(0, bounds.x0 - box.x0) + Math.max(0, box.x1 - bounds.x1) + Math.max(0, bounds.y0 - box.y0) + Math.max(0, box.y1 - bounds.y1);
        const dist = Math.hypot((box.x0 + box.x1) / 2 - d.x, (box.y0 + box.y1) / 2 - d.y);
        if (!best || spill < best.spill - 0.5 || (Math.abs(spill - best.spill) <= 0.5 && dist < best.dist)) best = { box, spill, dist };
        if (spill === 0 && dist < Math.max(lineH * 3, 90)) break;
        r -= 24;
      }
      const box = best.box;
      done = { box, anchor, x: anchor === 'start' ? box.x0 : anchor === 'end' ? box.x1 : box.x0 + w / 2, y: box.y0 + lineH / 2, lines, far: true };
    }
    if (!done) { omitted.push(d.id); continue; }
    boxes.push(done.box);
    let leader = null;
    if (done.far) {
      const bx = Math.max(done.box.x0, Math.min(d.x, done.box.x1)), by = Math.max(done.box.y0, Math.min(d.y, done.box.y1));
      const len = Math.hypot(bx - d.x, by - d.y);
      if (len > 16) leader = { x1: d.x + ((bx - d.x) * 9) / len, y1: d.y + ((by - d.y) * 9) / len, x2: bx, y2: by };
    }
    placed.push({ id: d.id, key: d.key, kind: d.kind, next: d.next, open: !!d.open, label: d.label, lines: done.lines, x: done.x, y: done.y, anchor: done.anchor, box: done.box, leader, opacity: d.opacity });
  }
  return { placed, omitted };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Markup for the prayer ring layer (segments, red forbidden arcs, seam marker, dots, labels). */
export function prayerRingMarkup(ring, labels, { fontUnits, titles = {} } = {}) {
  const out = [];
  for (const s of ring.segments) out.push(`<path class="rc-seg rc-${s.kind}" d="${s.d}" stroke-width="${RC.RW}" opacity="${s.opacity}"/>`);
  for (const r of ring.red) out.push(`<path class="rc-red" data-forbidden="${r.key}" d="${r.d}" stroke-width="${RC.RW - 2}" opacity="${Math.min(0.92, r.opacity)}"/>`);
  const seam = polar(RC.RP, ring.seam);
  out.push(`<g class="rc-seam" filter="url(#rcGlow)"><circle class="rc-seam-dot" cx="${f1(seam.x)}" cy="${f1(seam.y)}" r="8"/><circle class="rc-seam-core" cx="${f1(seam.x)}" cy="${f1(seam.y)}" r="3.4"/></g>`);
  for (const l of labels.placed) if (l.leader) out.push(`<path class="rc-leader rc-leader-${l.kind}" d="M${f1(l.leader.x1)} ${f1(l.leader.y1)}L${f1(l.leader.x2)} ${f1(l.leader.y2)}" opacity="${(0.55 * l.opacity).toFixed(2)}"/>`);
  for (const d of ring.dots) {
    const title = `<title>${esc(titles[d.id] || d.label)}</title>`;
    const at = `cx="${f1(d.x)}" cy="${f1(d.y)}"`;
    const data = `data-dot="${d.id}" opacity="${d.opacity.toFixed(2)}"`;
    if (d.next) out.push(`<g class="rc-dot rc-dot-next" ${data}>${title}<circle class="rc-next-halo" ${at} r="13"/><circle class="rc-next-core" ${at} r="7.5"/></g>`);
    else if (d.open) out.push(`<g class="rc-dot rc-dot-now" ${data}>${title}<circle class="rc-now-halo" ${at} r="14"/><circle class="rc-now-core" ${at} r="9"/></g>`);
    else if (d.kind === 'fard') out.push(`<g class="rc-dot rc-dot-fard" ${data}>${title}<circle ${at} r="7"/></g>`);
    else if (d.kind === 'forbidden') out.push(`<g class="rc-dot rc-dot-forbidden" ${data}>${title}<circle ${at} r="5.6"/></g>`);
    else out.push(`<g class="rc-dot rc-dot-vol" ${data}>${title}<circle ${at} r="5.2" stroke-width="2"/></g>`);
  }
  for (const l of labels.placed) {
    const lines = l.lines && l.lines.length > 1 ? l.lines : null;
    const size = l.font || fontUnits;
    const dy = (size * 1.3).toFixed(1);
    const body = lines
      ? lines.map((line, i) => `<tspan x="${f1(l.x)}"${i ? ` dy="${dy}"` : ''}>${esc(line)}</tspan>`).join('')
      : esc(l.label);
    const tone = l.next ? 'next' : l.open ? 'open' : l.kind;
    out.push(`<text class="rc-label rc-label-${tone}" data-label="${l.id}" x="${f1(l.x)}" y="${f1(l.y)}" text-anchor="${l.anchor}" dominant-baseline="central" font-size="${size.toFixed(1)}">${body}</text>`);
  }
  return out.join('');
}
