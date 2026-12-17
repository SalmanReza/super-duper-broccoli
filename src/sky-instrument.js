/* v4.1.0 astrolabe: “Sky display” plate inside design 2's four outer rings, with four round corner readouts.
   Pure markup builders (no DOM). Same 400-unit drawing and the same plate geometry (AV) as before, so the live sun,
   moon, trails, rotation, flip and star pointers keep working. Colours come from CSS variables (--si-*) set per theme. */
import { AV, digitsFor } from './astrolabe-view.js';
import { platePoint, plateRadiusOf, altitudeSamples, azimuthSamples, eclipticBandSamples, BRIGHT_STARS, equatorialFromAltAz } from './astrolabe.js';

const RAD = Math.PI / 180;
const f = n => (Math.round(n * 100) / 100).toString();
const pol = (r, deg, cx = AV.cx, cy = AV.cy) => ({ x: cx + r * Math.sin(deg * RAD), y: cy - r * Math.cos(deg * RAD) });
/** Limb angle of an azimuth. North (0°) is the north cardinal of this plate, which
    sits at the bottom; south (180°) is the noon side, at the top; east is to the left. */
export function azimuthOnLimb(azimuth) {
  return ((180 + Number(azimuth)) % 360 + 360) % 360;
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const line = (a, b) => `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`;
const arcD = (r, a0, a1, cx = AV.cx, cy = AV.cy) => { const A = pol(r, a0, cx, cy), B = pol(r, a1, cx, cy); return `M${f(A.x)} ${f(A.y)}A${f(r)} ${f(r)} 0 ${(a1 - a0) > 180 ? 1 : 0} 1 ${f(B.x)} ${f(B.y)}`; };

/** Radii of the rings, outside the plate (plate = AV.plateR = 126). */
export const SI = Object.freeze({
  plate: AV.plateR,
  ecl0: 128, ecl1: 139,           // ring 4: ecliptic (ticks, no month names)
  hour0: 141, hourNum: 155,       // ring 3: 24-hour
  comp0: 162, compNum: 175,       // ring 2: 0–360° compass
  live: 184, liveW: 3.4,          // ring 1: live arc ring (sun, twilight, moon)
  rim: 189,
  corner: Object.freeze({ r: 33, at: Object.freeze({ sun: [36, 36], moon: [364, 36], twilight: [36, 364], age: [364, 364] }) })
});
/** Live ring quadrants, drawn on the same centre as the mater so they turn with the dial:
    sun altitude, moon lit, moon age, twilight. */
export const LIVE_ARCS = Object.freeze({ sun: [-86, -4], moon: [4, 86], age: [94, 176], twilight: [184, 266] });

const W = (lang, en, bn) => (lang === 'bn' ? bn : en);
export const WORDS = Object.freeze({
  noon: ['NOON', 'দুপুর'], midnight: ['MIDNIGHT', 'মধ্যরাত'], sun: ['SUN', 'সূর্য'], moon: ['MOON', 'চাঁদ'],
  twilight: ['TWILIGHT', 'গোধূলি'], age: ['MOON AGE', 'চাঁদের বয়স'],
  N: ['N', 'উ'], E: ['E', 'পূ'], S: ['S', 'দ'], W: ['W', 'প']
});
const word = (k, lang) => WORDS[k][lang === 'bn' ? 1 : 0];
const tip = (kind, key = '') => ` data-tip="${esc(kind)}"${key ? ` data-tip-key="${esc(key)}"` : ''}`;

/* constellation figures (J2000 RA/Dec of the stars used) */
export const CON_STARS = Object.freeze({
  Betelgeuse: [88.793, 7.407], Bellatrix: [81.283, 6.350], Alnitak: [85.190, -1.943], Alnilam: [84.053, -1.202], Mintaka: [83.002, -0.299], Saiph: [86.939, -9.670], Rigel: [78.634, -8.202], Meissa: [83.784, 9.934],
  Aldebaran: [68.980, 16.509], Elnath: [81.573, 28.608], ZetaTau: [84.411, 21.143], ThetaTau: [67.166, 15.871], GammaTau: [64.948, 15.628], EpsilonTau: [67.154, 19.180],
  Castor: [113.650, 31.888], Pollux: [116.329, 28.026], Alhena: [99.428, 16.399], Mebsuta: [100.983, 25.131], Tejat: [95.740, 22.514], Propus: [93.719, 22.507], Wasat: [110.031, 21.982], Mekbuda: [106.027, 20.570],
  Sirius: [101.287, -16.716], Mirzam: [95.675, -17.956], Wezen: [107.098, -26.393], Adhara: [104.656, -28.972], Aludra: [111.024, -29.303],
  Dubhe: [165.932, 61.751], Merak: [165.460, 56.382], Phecda: [178.458, 53.695], Megrez: [183.857, 57.033], Alioth: [193.507, 55.960], Mizar: [200.981, 54.925], Alkaid: [206.886, 49.313],
  Caph: [2.295, 59.150], Schedar: [10.127, 56.537], GammaCas: [14.177, 60.717], Ruchbah: [21.454, 60.235], Segin: [28.599, 63.670],
  Deneb: [310.358, 45.280], Sadr: [305.557, 40.257], Albireo: [292.680, 27.960], Gienah: [311.553, 33.970], DeltaCyg: [296.244, 45.131],
  Regulus: [152.093, 11.967], Algieba: [154.993, 19.842], Denebola: [177.265, 14.572], Zosma: [168.527, 20.524], Chertan: [168.560, 15.430], Adhafera: [154.173, 23.417], RasElased: [148.191, 23.774],
  Antares: [247.351, -26.432], Dschubba: [240.083, -22.622], Acrab: [241.359, -19.805], Shaula: [263.402, -37.104], Sargas: [264.330, -42.998], Larawag: [252.541, -34.293],
  Altair: [297.696, 8.868], Tarazed: [296.565, 10.613], Alshain: [298.828, 6.407],
  Vega: [279.234, 38.784], Sheliak: [282.520, 33.363], Sulafat: [284.736, 32.690]
});
export const CONSTELLATIONS = Object.freeze({
  Orion: { bn: 'কালপুরুষ', segs: [['Meissa', 'Betelgeuse'], ['Meissa', 'Bellatrix'], ['Betelgeuse', 'Alnitak'], ['Bellatrix', 'Mintaka'], ['Alnitak', 'Alnilam'], ['Alnilam', 'Mintaka'], ['Alnitak', 'Saiph'], ['Mintaka', 'Rigel']] },
  Taurus: { bn: 'বৃষ', segs: [['EpsilonTau', 'GammaTau'], ['GammaTau', 'ThetaTau'], ['ThetaTau', 'Aldebaran'], ['Aldebaran', 'ZetaTau'], ['EpsilonTau', 'Elnath']] },
  Gemini: { bn: 'মিথুন', segs: [['Castor', 'Mebsuta'], ['Mebsuta', 'Tejat'], ['Tejat', 'Propus'], ['Pollux', 'Wasat'], ['Wasat', 'Mebsuta'], ['Wasat', 'Mekbuda'], ['Mekbuda', 'Alhena']] },
  'Canis Major': { bn: 'বৃহৎ কুকুর', segs: [['Mirzam', 'Sirius'], ['Sirius', 'Wezen'], ['Wezen', 'Adhara'], ['Wezen', 'Aludra']] },
  'Ursa Major': { bn: 'সপ্তর্ষি', segs: [['Dubhe', 'Merak'], ['Merak', 'Phecda'], ['Phecda', 'Megrez'], ['Megrez', 'Dubhe'], ['Megrez', 'Alioth'], ['Alioth', 'Mizar'], ['Mizar', 'Alkaid']] },
  Cassiopeia: { bn: 'ক্যাসিওপিয়া', segs: [['Caph', 'Schedar'], ['Schedar', 'GammaCas'], ['GammaCas', 'Ruchbah'], ['Ruchbah', 'Segin']] },
  Cygnus: { bn: 'বক', segs: [['Deneb', 'Sadr'], ['Sadr', 'Albireo'], ['DeltaCyg', 'Sadr'], ['Sadr', 'Gienah']] },
  Leo: { bn: 'সিংহ', segs: [['Regulus', 'Algieba'], ['Algieba', 'Adhafera'], ['Adhafera', 'RasElased'], ['Algieba', 'Zosma'], ['Zosma', 'Denebola'], ['Denebola', 'Chertan'], ['Chertan', 'Regulus'], ['Chertan', 'Zosma']] },
  Scorpius: { bn: 'বৃশ্চিক', segs: [['Acrab', 'Dschubba'], ['Dschubba', 'Antares'], ['Antares', 'Larawag'], ['Larawag', 'Shaula'], ['Shaula', 'Sargas']] },
  Aquila: { bn: 'ঈগল', segs: [['Tarazed', 'Altair'], ['Altair', 'Alshain']] },
  Lyra: { bn: 'বীণা', segs: [['Vega', 'Sheliak'], ['Sheliak', 'Sulafat'], ['Sulafat', 'Vega']] }
});

/* v5.7.0 layered glass. The plate, the rete and the rule are drawn as three sheets of
   tinted glass stacked a little apart: each has a translucent body, a bright bevel on its
   top edge, a dark hairline on its lower edge, and a soft shadow on the sheet below it.
   These are plain shapes and gradients (no filters), drawn once with the art; they turn
   only because their parent group already turns. None of them take the pointer, so every
   hit area and hover tip stays as it was. Colours are theme variables (styles.css). */
function glassDefs() {
  return '<linearGradient id="siGlassSheen" x1="0.15" y1="0" x2="0.7" y2="1"><stop offset="0" class="si-sheen-hi"/><stop offset=".42" class="si-sheen-mid"/><stop offset="1" class="si-sheen-lo"/></linearGradient>' +
    '<radialGradient id="siPlateRecess" cx=".5" cy=".5" r=".5"><stop offset=".82" class="si-recess-clear"/><stop offset="1" class="si-recess-dark"/></radialGradient>' +
    '<linearGradient id="siRuleGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="si-rule-edge"/><stop offset=".35" class="si-rule-body"/><stop offset=".5" class="si-rule-hi"/><stop offset=".65" class="si-rule-body"/><stop offset="1" class="si-rule-edge"/></linearGradient>';
}

export function siDefs() {
  const { cx, cy, plateR } = AV;
  return `<clipPath id="avPlateClip"><circle cx="${cx}" cy="${cy}" r="${SI.ecl1 + 0.6}"/></clipPath>` +
    `<clipPath id="siInnerClip"><circle cx="${cx}" cy="${cy}" r="${plateR}"/></clipPath>` +
    `<linearGradient id="siSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="si-sky-top"/><stop offset="1" class="si-sky-bottom"/></linearGradient>` +
    `<radialGradient id="siSunBody" cx="38%" cy="36%" r="68%"><stop offset="0" stop-color="#fff6d4"/><stop offset=".55" stop-color="#ffb43a"/><stop offset="1" stop-color="#d86a10"/></radialGradient>` +
    `<radialGradient id="siMoonBody" cx="40%" cy="36%" r="66%"><stop offset="0" stop-color="#f7f4ee"/><stop offset=".62" stop-color="#c9c3b6"/><stop offset="1" stop-color="#7e786c"/></radialGradient>` +
    `<radialGradient id="siDiscFade" cx=".5" cy=".5" r=".5"><stop offset="0.985" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>` +
    `<mask id="siDiscMask" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#siDiscFade)"/></mask>` +
    `<filter id="avSoftGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6"/></filter>` +
    `<clipPath id="avMoonClip"><path id="avMoonClipPath" d=""/></clipPath>` + glassDefs();
}

/** The four outer rings that do not turn with the sky: rim, live ring track, compass and 24-hour scales. */
export function siRingsMarkup(lang = 'en') {
  const { cx, cy } = AV;
  let o = `<circle class="si-face" cx="${cx}" cy="${cy}" r="${SI.rim + 1.5}"${tip('face')}/>`;
  o += `<circle class="si-band" cx="${cx}" cy="${cy}" r="${(SI.hour0 + SI.comp0) / 2}" stroke-width="${SI.comp0 - SI.hour0}" fill="none"/>`;
  // ring 1: live arc ring — tracks (the live arcs are drawn by siLiveMarkup)
  o += `<g class="si-live-ring"${tip('live')}>`;
  for (const [k, [a0, a1]] of Object.entries(LIVE_ARCS)) o += `<path class="si-gauge-track" d="${arcD(SI.live, a0, a1)}" stroke-width="${SI.liveW}"${tip('live', k)}/>`;
  o += '</g>';
  o += `<circle class="si-rim" cx="${cx}" cy="${cy}" r="${SI.rim}" fill="none" stroke-width=".9"/>`;
  // ring 2: compass degrees 0–360
  let major = '', mid = '', fine = '';
  for (let d = 0; d < 360; d++) {
    const th = azimuthOnLimb(d);
    const len = d % 10 === 0 ? 7 : d % 5 === 0 ? 5 : 2.8;
    const seg = line(pol(SI.comp0, th), pol(SI.comp0 + len, th));
    if (d % 10 === 0) major += seg; else if (d % 5 === 0) mid += seg; else fine += seg;
  }
  o += `<g class="si-compass"${tip('compass')}><circle class="si-tick" cx="${cx}" cy="${cy}" r="${SI.comp0}" fill="none" stroke-width=".7"/>` +
    `<path class="si-tick" d="${major}" stroke-width=".8"/><path class="si-tick" d="${mid}" stroke-width=".55"/><path class="si-tick-minor av-detail" d="${fine}" stroke-width=".4"/>`;
  for (let d = 0; d < 360; d += 10) {
    const q = pol(SI.compNum, azimuthOnLimb(d));
    o += `<text class="si-cnum${d % 30 ? ' av-detail' : ''}" x="${f(q.x)}" y="${f(q.y)}" dominant-baseline="central" text-anchor="middle">${digitsFor(d, lang)}</text>`;
  }
  o += '</g>';
  // ring 3: 24-hour (local solar hour angle: noon at the top, midnight at the bottom)
  let hMaj = '', hQ = '', hFine = '';
  for (let i = 0; i < 288; i++) {
    const th = i * 1.25;
    const len = i % 12 === 0 ? 8 : i % 3 === 0 ? 5 : 2.6;
    const seg = line(pol(SI.hour0, th), pol(SI.hour0 + len, th));
    if (i % 12 === 0) hMaj += seg; else if (i % 3 === 0) hQ += seg; else hFine += seg;
  }
  o += `<g class="si-hours"${tip('hours')}><circle class="si-tick" cx="${cx}" cy="${cy}" r="${SI.hour0}" fill="none" stroke-width=".7"/>` +
    `<path class="si-tick" d="${hMaj}" stroke-width=".9"/><path class="si-tick" d="${hQ}" stroke-width=".55"/><path class="si-tick-minor av-detail" d="${hFine}" stroke-width=".4"/>`;
  for (let h = 0; h < 24; h++) {
    const q = pol(SI.hourNum, ((h - 12) * 15 + 360) % 360);
    o += `<text class="si-hnum${h % 6 === 0 ? ' is-major' : ''}" x="${f(q.x)}" y="${f(q.y)}" dominant-baseline="central" text-anchor="middle">${digitsFor(String(h).padStart(2, '0'), lang)}</text>`;
  }
  o += '</g>';
  // ring 4 frame (its ticks turn with the sky, see siReteMarkup)
  o += `<circle class="si-tick" cx="${cx}" cy="${cy}" r="${SI.ecl1}" fill="none" stroke-width=".7"/>`;
  return o;
}

/** The plate: ground, sky above the horizon, altitude/azimuth grid, tropics, twilight lines, horizon, cardinals. */
export function siPlateMarkup(lat, lang = 'en') {
  const { cx, cy, plateR: R } = AV;
  const path = (samples, closed) => {
    // The shared samplesToPath rounds to a tenth of a unit (astrolabe.js stays the v3.0.5 file).
    // A tenth is a visible step once the dial is large, so the live plate keeps hundredths.
    let d = '';
    let pen = false;
    samples.forEach((sample, index) => {
      const p = platePoint(sample.declination, sample.hourAngle, cx, cy, R);
      d += `${pen ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`;
      pen = true;
      if (index === samples.length - 1 && closed && d) d += 'Z';
    });
    return d;
  };
  const hz = path(altitudeSamples(lat, 0, 180), true);
  let o = `<circle class="si-ground" cx="${cx}" cy="${cy}" r="${R + 1}"${tip('ground')}/>`;
  o += `<path class="si-sky" d="${hz}" fill="url(#siSky)" clip-path="url(#siInnerClip)"${tip('sky')}/>`;
  o += `<g clip-path="url(#siInnerClip)" fill="none">`;
  let fineAlt = '', fineAz = '', alt = '', az = '';
  for (let a = 5; a < 90; a += 10) fineAlt += path(altitudeSamples(lat, a, 120), true);
  for (let z = 7.5; z < 360; z += 15) fineAz += path(azimuthSamples(lat, z, 0, 88, 22));
  for (let a = 10; a < 90; a += 10) alt += path(altitudeSamples(lat, a, 120), true);
  for (let z = 0; z < 360; z += 15) az += path(azimuthSamples(lat, z, 0, 88, 22));
  o += `<path class="si-grid-fine av-detail" d="${fineAlt}${fineAz}" stroke-width=".3"/>`;
  o += `<path class="si-grid" d="${alt}"${tip('altitude')} stroke-width=".45"/><path class="si-grid" d="${az}"${tip('azimuth')} stroke-width=".4"/>`;
  for (const [dec, k] of [[23.44, 'cancer'], [0, 'equator'], [-23.44, 'capricorn']]) o += `<circle class="si-grid${k === 'cancer' ? ' is-dashed' : ''}" cx="${cx}" cy="${cy}" r="${f(plateRadiusOf(dec) * R)}" stroke-width=".55"${tip('circle', k)}/>`;
  for (const a of [-6, -12, -18]) o += `<path class="si-twilight" d="${path(altitudeSamples(lat, a, 144), true)}" stroke-width=".7" stroke-dasharray="1.2 2.6" stroke-linecap="round"${tip('twilightLine', String(-a))}/>`;
  o += `<path class="si-grid" d="M${cx} ${cy - R}V${cy + R}" stroke-width=".5"${tip('meridian')}/>`;
  o += `<path class="si-horizon" d="${hz}" stroke-width="1.4" stroke-linejoin="round"${tip('horizon')}/>`;
  o += '</g>';
  // twilight degree labels (large sizes)
  for (const a of [-6, -12, -18]) {
    const q = equatorialFromAltAz(a, 235, lat); const p = platePoint(q.declination, q.hourAngle, cx, cy, R);
    if (Math.hypot(p.x - cx, p.y - cy) < R - 6) o += `<text class="si-twl av-detail" x="${f(p.x + 2.5)}" y="${f(p.y + 2)}">${digitsFor(String(a), lang).replace('-', '−')}°</text>`;
  }
  // cardinals on the horizon
  for (const [a, k] of [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']]) {
    const q = equatorialFromAltAz(0, a, lat); const p = platePoint(q.declination, q.hourAngle, cx, cy, R);
    if (Math.hypot(p.x - cx, p.y - cy) > R - 3) continue;
    o += `<g class="si-cardinal"${tip('cardinal', k)}><circle cx="${f(p.x)}" cy="${f(p.y)}" r="5.6" stroke-width=".8"/><text x="${f(p.x)}" y="${f(p.y)}" dominant-baseline="central" text-anchor="middle">${word(k, lang)}</text></g>`;
  }
  o += `<text class="si-word" x="${cx}" y="${cy - R + 11}" text-anchor="middle"${tip('noon')}>${word('noon', lang)}</text>`;
  o += `<text class="si-word" x="${cx}" y="${cy + R - 7}" text-anchor="middle"${tip('midnight')}>${word('midnight', lang)}</text>`;
  // v5.7.0 glass plate: the plate sits down in the mater (a soft darkening at its rim) under a fixed sheen.
  o += `<g class="si-glass si-glass-plate" pointer-events="none"><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#siPlateRecess)"/><circle class="si-glass-sheen" cx="${cx}" cy="${cy}" r="${R}" fill="url(#siGlassSheen)"/></g>`;
  o += `<circle class="si-plate-edge" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke-width="1"/>`;
  o += `<circle class="si-glass-bevel-lo" cx="${cx}" cy="${cy}" r="${R - 1.1}" fill="none" stroke-width=".5" pointer-events="none"/>`;
  return o;
}

/** Turns with the sky (rotated by local sidereal time): ecliptic line and ring ticks, constellation lines, stars. */
export function siReteMarkup() {
  const { cx, cy, plateR: R } = AV;
  const P = (dec, ra) => platePoint(dec, -ra, cx, cy, R);
  const pts = eclipticBandSamples(0, 180).map(s => P(s.declination, s.rightAscension));
  const sheetR = SI.ecl1;
  const eclD = pts.map((p, i) => `${i ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`).join('') + 'Z';
  // v5.7.0 glass rete: a soft shadow on the plate just inside its ring, then the tinted sheet with its own sheen.
  let o = `<g class="si-glass si-glass-rete" pointer-events="none"><circle class="si-glass-shadow" cx="${cx}" cy="${cy}" r="${SI.ecl0 - 2.2}" fill="none" stroke-width="5"/><circle class="si-glass-shadow is-near" cx="${cx}" cy="${cy}" r="${SI.ecl0 - 0.9}" fill="none" stroke-width="2"/><circle class="si-glass-body" cx="${cx}" cy="${cy}" r="${sheetR}"/><circle class="si-glass-sheen" cx="${cx}" cy="${cy}" r="${sheetR}" fill="url(#siGlassSheen)"/></g>`;
  o += `<g clip-path="url(#siInnerClip)"><path class="si-glass-lift" d="${eclD}" fill="none" stroke-width="2.6" pointer-events="none"/><path class="si-ecliptic" d="${eclD}" fill="none" stroke-width=".8" stroke-dasharray="4 1.6"${tip('ecliptic')}/>`;
  // constellation lines and their stars
  for (const [name, c] of Object.entries(CONSTELLATIONS)) {
    let d = '';
    for (const [a, b] of c.segs) { const A = CON_STARS[a], B = CON_STARS[b]; d += line(P(A[1], A[0]), P(B[1], B[0])); }
    o += `<path class="si-con" d="${d}" fill="none" stroke-width=".55" stroke-dasharray="1 1.6" stroke-linecap="round"${tip('constellation', name)}/>`;
  }
  const named = new Set(BRIGHT_STARS.map(s => s.name));
  for (const [name, [ra, dec]] of Object.entries(CON_STARS)) {
    if (named.has(name)) continue;
    const p = P(dec, ra);
    o += `<circle class="si-star-dim" cx="${f(p.x)}" cy="${f(p.y)}" r=".9"${tip('star', name)}/>`;
  }
  for (const s of BRIGHT_STARS) { const p = P(s.dec, s.ra); o += `<circle class="si-star" cx="${f(p.x)}" cy="${f(p.y)}" r="1.5"${tip('star', s.name)}/>`; }
  o += '</g>';
  // ring 4: ecliptic ticks every 2° of longitude (5 steps = 10°, 15 steps = 30°); no month names
  let big = '', mid = '', fine = '';
  for (let i = 0; i < 180; i++) {
    const lon = i * 2, e = 23.4393 * RAD;
    const ra = (Math.atan2(Math.cos(e) * Math.sin(lon * RAD), Math.cos(lon * RAD)) / RAD + 360) % 360;
    const th = -ra;
    const len = i % 15 === 0 ? 8 : i % 5 === 0 ? 5.5 : 3;
    const seg = line(pol(SI.ecl0, th), pol(SI.ecl0 + len, th));
    if (i % 15 === 0) big += seg; else if (i % 5 === 0) mid += seg; else fine += seg;
  }
  o += `<g class="si-ecl-ring"${tip('eclipticRing')}><circle class="si-ecl-band" cx="${cx}" cy="${cy}" r="${(SI.ecl0 + SI.ecl1) / 2}" stroke-width="${SI.ecl1 - SI.ecl0}" fill="none"/><path class="si-tick" d="${big}" stroke-width=".9"/><path class="si-tick" d="${mid}" stroke-width=".6"/><path class="si-tick-minor" d="${fine}" stroke-width=".4"/></g>`;
  o += `<g class="si-glass" pointer-events="none"><circle class="si-glass-bevel-hi" cx="${cx}" cy="${cy}" r="${sheetR - 0.35}" fill="none" stroke-width=".6"/><circle class="si-glass-bevel-lo" cx="${cx}" cy="${cy}" r="${SI.ecl0 + 0.3}" fill="none" stroke-width=".5"/></g>`;
  return o;
}

/** The hour ring carries the solar time. There is no arrow on the sun: the photosphere is the sun. */
/* v5.7.0: the rule is the top glass sheet, a clear bar through the pivot. app.js already turns this group
   to the sun's hour angle every second (noon at the top), so the bar lies across the sun's hour on the
   24-hour ring. It has no arrowhead; the photosphere is still the sun. */
export function siRuleMarkup() {
  const { cx, cy } = AV;
  const len = SI.ecl1 - 1, w = 7.2, x = cx - w / 2;
  return '<g class="si-glass si-glass-rule" pointer-events="none">' +
    `<rect class="si-rule-shadow" x="${f(x - 1.6)}" y="${f(cy - len - 0.6)}" width="${f(w + 3.2)}" height="${f(2 * len + 1.2)}" rx="${f(w / 2 + 1.6)}"/>` +
    `<rect class="si-rule-sheet" x="${f(x)}" y="${f(cy - len)}" width="${f(w)}" height="${f(2 * len)}" rx="${f(w / 2)}" fill="url(#siRuleGlass)"/>` +
    `<rect class="si-glass-bevel-hi" x="${f(x + 0.4)}" y="${f(cy - len + 0.4)}" width="${f(w - 0.8)}" height="${f(2 * len - 0.8)}" rx="${f(w / 2 - 0.4)}" fill="none" stroke-width=".5"/>` +
    `<path class="si-rule-fiducial" d="M${cx} ${f(cy - len + 2)}V${f(cy + len - 2)}" stroke-width=".45"/>` +
    `<circle class="si-rule-hub" cx="${cx}" cy="${cy}" r="3.4" stroke-width=".5"/></g>`;
}
export function siPivotMarkup() { return `<circle class="si-pivot" cx="${AV.cx}" cy="${AV.cy}" r="1.6"/>`; }

/* label sides chosen so neighbours (Mars and Jupiter often travel together) do not collide */
const PLANET_LABEL_AT = { mercury: [7.6, 6.4, 'start'], venus: [8.6, -4.6, 'start'], mars: [-8.2, -6.4, 'end'], jupiter: [9.8, 8.8, 'start'], saturn: [11.4, -5.4, 'start'] };
const PLANET_DISC = { mercury: 4.6, venus: 5.8, mars: 5.2, jupiter: 7.2 };
/** Planets: NASA photographs at the live place (siPlanetMarkup gives one planet's mark at 0,0).
    Venus, Mars and Jupiter are discs. Saturn is a spinning globe inside the rings:
    the Cassini frame's centre is the ball, and the rings stay in the equatorial plane. */
export function siPlanetMarkup(name, label = '') {
  const at = PLANET_LABEL_AT[name] || [8, -4, 'start'];
  const r = PLANET_DISC[name] || 5.2;
  const photo = name === 'saturn'
    ? `<g class="si-planet-photo si-saturn-photo"><g class="si-planet-spin"><image class="si-saturn-globe" href="sky/saturn.png" x="-3.26" y="-3.26" width="6.52" height="6.52" preserveAspectRatio="xMidYMid slice" mask="url(#siDiscMask)"/></g><ellipse class="si-planet-ring si-saturn-rings" cx="0" cy="0" rx="8.2" ry="1.25" fill="none" stroke-width="1.05"/><ellipse class="si-planet-ring si-saturn-rings" cx="0" cy="0" rx="6.55" ry="0.95" fill="none" stroke-width="0.4"/></g>`
    : `<image class="si-planet-photo" href="sky/${name}.png" x="-${r}" y="-${r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" mask="url(#siDiscMask)"/>`;
  const hit = name === 'saturn'
    ? `<ellipse class="si-planet-hit" cx="0" cy="0" rx="8.2" ry="3.26" fill="#000" fill-opacity="0.001" pointer-events="all"/>`
    : `<circle class="si-planet-hit" r="${r}" fill="#000" fill-opacity="0.001" pointer-events="all"/>`;
  return `<g class="si-planet si-${name}"${tip('planet', name)}>${photo}${hit}<text class="si-planet-name av-detail" x="${at[0]}" y="${at[1]}" text-anchor="${at[2]}">${esc(label)}</text></g>`;
}

/** Live arc ring only. The corner readouts were removed: the live ring already shows those facts. */
export function siOverlayMarkup() {
  return '<g id="siLive" class="si-live"></g>';
}
/** Live arc and gauge geometry for a 0..1 fraction. */
export function gaugePath(r, a0, a1, frac, cx = AV.cx, cy = AV.cy) {
  const t = Math.max(0.02, Math.min(1, Number(frac) || 0));
  return arcD(r, a0, a0 + (a1 - a0) * t, cx, cy);
}
export function liveRingMarkup(fr) {
  let o = '';
  for (const [k, [a0, a1]] of Object.entries(LIVE_ARCS)) o += `<path class="si-live-arc si-live-${k}" d="${gaugePath(SI.live, a0, a1, fr[k])}" stroke-width="${SI.liveW}" fill="none" stroke-linecap="round"${tip('live', k)}/>`;
  return o;
}
export function cornerGaugePath(k, frac) { const [x, y] = SI.corner.at[k]; return gaugePath(SI.corner.r - 3.4, -140, 140, frac, x, y); }

/** 16-point compass word for an azimuth. */
const POINTS_EN = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const POINTS_BN = ['উ', 'উউপূ', 'উপূ', 'পূউপূ', 'পূ', 'পূদপূ', 'দপূ', 'দদপূ', 'দ', 'দদপ', 'দপ', 'পদপ', 'প', 'পউপ', 'উপ', 'উউপ'];
export const compassPoint = (az, lang = 'en') => (lang === 'bn' ? POINTS_BN : POINTS_EN)[Math.round((((az % 360) + 360) % 360) / 22.5) % 16];
export const signedDeg = (v, lang = 'en', dp = 1) => digitsFor(`${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(dp)}°`, lang);

/** A hairline at the limb only. A ring across the face hides the photograph. */
function jewelSetting(radius, kind) {
  const R = Number(radius);
  const sw = Math.min(0.18, Math.max(0.1, R * 0.012));
  const outer = Math.max(0.4, R - sw);
  return `<g class="si-jewel si-${kind}-jewel" aria-hidden="true"><circle class="si-tick" r="${f(outer)}" fill="none" stroke-width="${f(sw)}" stroke-linecap="round"/></g>`;
}
/** Sun and moon discs. The photosphere and the lunar surface are NASA images
    (SDO/HMI continuum, SVS LRO colour map), at 4K, drawn as spheres. The disc
    radius 10.7 is the scale the app multiplies by the real angular size.
    .av-sun-rays stays so that group can still turn. .av-moon-turn faces the sun;
    the surface itself does not spin. The lit limb is a path in that group.
    An engraved ring sits inside the limb, in the same language as the plate. */
export function siSunMarkup(radius = 10.7) {
  /* Disc radius is the scale the app uses for the real angular size. No glow and no rays:
     anything outside that radius would make the sun look larger than the moon.
     A soft mask only trims the square photo's corners. It does not fade the surface. */
  const r = f(radius);
  const d = f(radius * 2);
  return `<g${tip('sun')}><g class="av-sun-rays"></g><circle class="si-sun-body" r="${r}" fill="url(#siSunBody)"/><image class="si-sun-photo" href="sky/sun.png" x="-${r}" y="-${r}" width="${d}" height="${d}" preserveAspectRatio="xMidYMid slice" mask="url(#siDiscMask)"/><circle class="si-sun-disc" r="${r}" fill="none" stroke="none"/>${jewelSetting(radius, 'sun')}</g>`;
}
export function siMoonMarkup(radius) {
  const r = f(radius);
  const d = f(radius * 2);
  return `<g${tip('moon')}><circle class="si-moon-dark" r="${r}"/><image class="si-moon-photo" href="sky/moon.png" x="-${r}" y="-${r}" width="${d}" height="${d}" preserveAspectRatio="xMidYMid slice" mask="url(#siDiscMask)"/><g class="av-moon-turn"><path class="si-moon-shade" fill-rule="evenodd" d=""/><path class="si-moon-lit" d=""/></g>${jewelSetting(radius, 'moon')}<circle class="si-moon-edge" r="${r}" fill="none"/></g>`;
}
/** Small phase disc for the moon-age readout (lit part drawn with the app's moonLitPath). */
export function siMiniMoon(litPath, r = 6) {
  return `<circle class="si-moon-dark" r="${r}"/><path class="si-moon-lit" d="${litPath}"/><circle class="si-moon-ring" r="${r}" fill="none" stroke-width=".6"/>`;
}
