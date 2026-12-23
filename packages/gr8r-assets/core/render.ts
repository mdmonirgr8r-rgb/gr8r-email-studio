import type { Glyph, Shape } from './types';
import { autoColors, dark, light, mix, safeColor, HEX } from './color';
import { gridPath, halftone, pixelGrid, polys } from './raster';
import { distance, flatten, halves, inside, splitSubs, tidy } from './path';
import { motionCss, originOf, poseAt, poseAttrs, resolveTracks, type Motion, type Part, type Pose } from './motion';

export const STYLES = ['glass', 'layered', 'color', 'pixel', 'halftone', 'duotone', 'line', 'outline', 'outline-duo', 'fill', 'fill-duo', 'soft', '3d'] as const;
export type StyleId = (typeof STYLES)[number];
export const STYLE_INFO: Record<StyleId, { name: string; note: string; group: 'Rich' | 'Texture' | 'Line' | 'Solid'; stroke: number; sound: string }> = {
  glass: { name: 'Glass', note: 'Tinted glass inside the silhouette, with a clear edge and one reflection', group: 'Rich', stroke: 1.5, sound: 'glass-chime' },
  layered: { name: 'Layered', note: 'Shadow, plate, body, highlight and detail as separate groups', group: 'Rich', stroke: 1.5, sound: 'layered-tap' },
  color: { name: 'Color', note: 'Flat multicolor with a shade plane', group: 'Rich', stroke: 1.6, sound: 'soft-hover' },
  soft: { name: 'Soft', note: 'Matte clay with an inner glow', group: 'Rich', stroke: 1.7, sound: 'soft-hover' },
  '3d': { name: '3D-inspired', note: 'Extruded solid with a lit face', group: 'Rich', stroke: 1.6, sound: 'object-spatial' },
  pixel: { name: 'Pixel', note: 'Redrawn on a 16, 24 or 32 cell grid', group: 'Texture', stroke: 1.5, sound: 'pixel-tick' },
  halftone: { name: 'Halftone', note: 'Editorial dot screen with a light direction', group: 'Texture', stroke: 1.25, sound: 'soft-hover' },
  line: { name: 'Line', note: '1.5 unit stroke, round caps and joins', group: 'Line', stroke: 1.5, sound: 'line-tick' },
  outline: { name: 'Outline', note: '2 unit stroke, square caps and mitred joins', group: 'Line', stroke: 2, sound: 'line-tick' },
  'outline-duo': { name: 'Outline Duo', note: 'Two stroke colors split by part', group: 'Line', stroke: 1.5, sound: 'line-tick' },
  fill: { name: 'Fill', note: 'Solid silhouette with details cut through', group: 'Solid', stroke: 1.5, sound: 'soft-hover' },
  'fill-duo': { name: 'Fill Duo', note: 'Solid shapes at two strengths', group: 'Solid', stroke: 1.5, sound: 'soft-hover' },
  duotone: { name: 'Duotone', note: 'Tinted body under a crisp line', group: 'Solid', stroke: 1.5, sound: 'line-tick' },
};
export interface LayerEdit { hidden?: boolean; opacity?: number; color?: string }
export interface RenderOptions {
  style?: StyleId; size?: number; color?: string; color2?: string; stroke?: number;
  cap?: 'round' | 'square' | 'butt'; join?: 'round' | 'miter' | 'bevel';
  padding?: number; rotate?: number; opacity?: number; background?: string; radius?: number;
  shadow?: number; blur?: number; tone?: number; density?: number; contrast?: number; pixels?: 16 | 24 | 32;
  gradient?: { from: string; to: string; angle: number } | null;
  layers?: Record<string, LayerEdit>; order?: string[];
  motion?: Motion | null; trigger?: Motion['trigger']; time?: number;
  uid?: string; title?: string; xmlns?: boolean;
}
export interface Layer { name: string; part: Exclude<Part, 'all'>; markup: string }
const f = (v: number) => String(Math.round(v * 1000) / 1000);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const FULL = 'x="-6" y="-6" width="36" height="36"';
const isRich = (s: StyleId) => ['glass', 'layered', 'color', 'soft', '3d'].includes(s);
const tidied = new WeakMap<Shape, Shape>();
const split = new Map<string, [string, string]>();
/** Two tones for artwork made of strokes, following how it is built: shaft and head within each arrow, every other bar in a list, one arm and the other in a chevron. */
const tones = (d: string): [quiet: string, strong: string] => {
  let t = split.get(d); if (t) return t; const l = splitSubs(d);
  if (l.length < 2) t = halves(d);
  else {
    const p = l.map((x) => flatten(x)), ends = p.map((x) => x.flatMap((k) => [k.pts[0], k.pts[k.pts.length - 1]])), team = l.map((_, i) => i);
    for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (team[i] !== team[j] && (ends[i].some(([x, y]) => distance(p[j], x, y) < .8) || ends[j].some(([x, y]) => distance(p[i], x, y) < .8))) { const a = team[i], b = team[j]; team.forEach((v, k) => { if (v === a) team[k] = b; }); }
    const teams = [...new Set(team)], sizes = teams.map((v) => team.filter((x) => x === v).length), quiet = new Set<number>();
    if (sizes.every((n) => n === 1)) l.forEach((_, i) => { if (i % 2) quiet.add(i); });
    else teams.forEach((v, k) => { if (sizes[k] > 1) quiet.add(team.indexOf(v)); });
    t = [l.filter((_, i) => quiet.has(i)).join(''), l.filter((_, i) => !quiet.has(i)).join('')];
  }
  split.set(d, t); return t;
};
type Bounds = [number, number, number, number];
const bounds = (d: string): Bounds => { const p = flatten(d).flatMap((x) => x.pts), xs = p.map((v) => v[0]), ys = p.map((v) => v[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
const paired = new WeakMap<Shape, Shape>();
/** Matching parts that stand apart, such as two headphone cups, are one kind of thing and share one treatment. */
const pair = (q: Shape): Shape => {
  let t = paired.get(q); if (t) return t; t = q;
  if (q.b && q.s && !q.x) { const area = ([a, b, c, d]: Bounds) => (c - a) * (d - b), B = splitSubs(q.b).map(bounds), A = splitSubs(q.s).map(bounds), apart = A.every((x) => B.every((y) => x[0] > y[2] + 1 || x[2] < y[0] - 1 || x[1] > y[3] + 1 || x[3] < y[1] - 1)), big = Math.max(...B.map(area)); if (apart && A.every((x) => area(x) > big * .5 && area(x) < big * 2)) t = { ...q, b: q.b + q.s, s: undefined }; }
  paired.set(q, t); return t;
};
const clean = (s: Shape): Shape => { let t = tidied.get(s); if (!t) { t = { ...s }; for (const k of ['b', 's', 'd', 'o', 'f', 'g', 'k', 'ho', 'hg'] as const) if (t[k]) t[k] = tidy(t[k]!); tidied.set(s, t); } return t; };

const contains = (q: Shape) => {
  const box = (k: 'b' | 's') => { const p = polys(q)[k]!.flatMap((x) => x.pts), xs = p.map((v) => v[0]), ys = p.map((v) => v[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const b = box('b'), s = box('s');
  return s[0] > b[0] + .8 && s[1] > b[1] + .8 && s[2] < b[2] - .8 && s[3] <= b[3];
};
const object = (id: string) => id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('').replace(/^\d/, (n) => `N${n}`);
/** Layers are named after the thing drawn: Bell-Body, Bell-Highlight, FolderLock-Status. */
export const layerName = (id: string, role: string, badge = false) => `${object(id)}-${badge && role === 'Accent' ? 'Status' : badge && role === 'Marks' ? 'Status-Fill' : role === 'Main-Shape' ? 'Body' : role}`;
/** The role behind a layer name, so edits saved under either name keep working. */
const roleOf = (id: string, name: string) => { const p = `${object(id)}-`; if (!name.startsWith(p)) return name; const r = name.slice(p.length); return r === 'Body' ? 'Main-Shape' : r === 'Status' ? 'Accent' : r === 'Status-Fill' ? 'Marks' : r; };
const bare = new WeakMap<Shape, Shape>();
/** The drawing underneath a status, exactly as it looks without one. */
const hostOf = (q: Shape): Shape => { let t = bare.get(q); if (!t) bare.set(q, t = { b: q.b, s: q.s, d: q.d, f: q.f, o: q.ho, g: q.hg, x: q.x }); return t; };
/** Build the named layers of an icon in one style, plus the defs they rely on. */
export function buildLayers(glyph: Pick<Glyph, 'id' | 'category' | 'shape' | 'base'>, given: RenderOptions = {}): { layers: Layer[]; defs: string; c1: string; c2: string } {
  const o = given.layers ? { ...given, layers: Object.fromEntries(Object.entries(given.layers).map(([k, v]) => [roleOf(glyph.id, k), v])) } : given;
  const style = o.style ?? 'line', q = pair(clean(glyph.shape)), uid = o.uid ?? 'lm', info = STYLE_INFO[style];
  if (q.k && style !== 'pixel') {
    const host = buildLayers({ ...glyph, shape: hostOf(q) }, { ...given, style, uid, layers: o.layers }), col = safeColor(o.color, isRich(style) && HEX.test(host.c1) ? host.c1 : 'currentColor'), sig = HEX.test(o.layers?.Accent?.color ?? '') ? o.layers!.Accent.color! : col;
    const defs = `${host.defs}<mask id="${uid}-room" maskUnits="userSpaceOnUse" ${FULL}><rect ${FULL} fill="#fff"/><path d="${q.k}" fill="#000"/></mask>${host.layers.some((l) => /Shadow$/.test(l.name)) ? `<mask id="${uid}-clear" maskUnits="userSpaceOnUse" ${FULL}><rect ${FULL} fill="#fff"/><path d="${q.k}" fill="#000" stroke="#000" stroke-width="3.600"/></mask>` : ''}`, w = o.stroke ?? info.stroke;
    const paint = (c: string, k = 1) => (q.o ? `<path d="${q.o}" fill="none" stroke="${c}" stroke-width="${f(w * (q.g ? Math.min(k, .95) : k))}" stroke-linecap="${o.cap ?? (style === 'outline' ? 'butt' : 'round')}" stroke-linejoin="${o.join ?? (style === 'outline' ? 'miter' : 'round')}" pathLength="1"/>` : '') + (q.g ? `<path d="${q.g}" fill="${c}" fill-rule="evenodd" data-ink=""/>` : '');
    const at = (x: number, y: number, m: string, extra = '') => `<g transform="translate(${f(x)} ${f(y)})"${extra}>${m}</g>`, tone1 = isRich(style) ? dark(sig, .18) : sig, low = dark(sig, .5);
    // A status is small, so it stays one solid colour. Only the material changes with the style.
    const status = style === 'layered' ? at(.35, .55, paint(low, 1.45)) + paint(tone1, 1.45) : style === '3d' ? [4, 3, 2, 1].map((i) => at(i * .14, i * .2, paint(low, 1.4))).join('') + paint(sig, 1.4) : style === 'glass' ? at(0, .5, paint(low, 1.45), ' opacity=".25"') + paint(tone1, 1.45) + (q.o ? at(-.15, -.3, `<path d="${q.o}" fill="none" stroke="#fff" stroke-width=".4" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>`) : '') : style === 'soft' ? paint(tone1, 1.35) : style === 'color' ? paint(tone1, 1.3) : style === 'fill' || style === 'fill-duo' ? paint(sig, 1.35) : style === 'halftone' ? paint(sig, 1.2) : paint(sig);
    return { layers: [...host.layers.map((l) => ({ ...l, name: l.name.replace(/-Status(-Fill)?$/, (_, x) => (x ? '-Marks' : '-Accent')), /* A shadow keeps further away, or a smudge of it shows beside the status. */ markup: `<g mask="url(#${uid}-${/Shadow$/.test(l.name) ? 'clear' : 'room'})">${l.markup}</g>` })), { name: layerName(glyph.id, 'Accent', true), part: 'detail', markup: `<g data-status="">${status}</g>` }], defs, c1: host.c1, c2: host.c2 };
  }
  const auto = autoColors(glyph.id, glyph.category, glyph.base), rich = isRich(style);
  let c1 = safeColor(o.color, rich ? auto[0] : 'currentColor'), c2 = safeColor(o.color2, rich ? (o.color && HEX.test(c1) ? light(c1, .5) : auto[1]) : c1);
  if (rich && !HEX.test(c1)) c1 = auto[0];
  if (rich && !HEX.test(c2)) c2 = auto[1];
  const sw = o.stroke ?? info.stroke, cap = o.cap ?? (style === 'outline' ? 'butt' : 'round'), join = o.join ?? (style === 'outline' ? 'miter' : 'round');
  const tone = o.tone ?? .3, layers: Layer[] = []; let defs = '';
  const ink = (name: string, d: string) => (HEX.test(o.layers?.[name]?.color ?? '') ? o.layers![name].color! : d);
  const S = (d: string, col: string, w = sw, x = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="${cap}" stroke-linejoin="${join}" pathLength="1"${x}/>`;
  // Closed shapes carry a matching outline so solid and line styles share one silhouette.
  const F = (d: string, col: string, w = sw, x = '') => `<path d="${d}" fill="${col}" fill-rule="evenodd"${w ? ` stroke="${col}" stroke-width="${f(w)}" stroke-linejoin="${join === 'miter' ? 'miter' : 'round'}"` : ''} data-ink=""${x}/>`;
  const P = (d: string, col: string, x = '') => `<path d="${d}" fill="${col}" fill-rule="evenodd" data-ink=""${x}/>`;
  const add = (name: string, part: Layer['part'], ...m: (string | false | undefined)[]) => { const s = m.filter(Boolean).join(''); if (s) layers.push({ name, part, markup: s }); };
  const lin = (id: string, a: string, b: string, ang = 90, oa = 1, ob = 1) => {
    const t = ((ang - 90) * Math.PI) / 180, dx = -Math.sin(t) * 10, dy = Math.cos(t) * 10;
    defs += `<linearGradient id="${uid}-${id}" gradientUnits="userSpaceOnUse" x1="${f(12 - dx)}" y1="${f(12 - dy)}" x2="${f(12 + dx)}" y2="${f(12 + dy)}"><stop stop-color="${a}"${oa < 1 ? ` stop-opacity="${oa}"` : ''}/><stop offset="1" stop-color="${b}"${ob < 1 ? ` stop-opacity="${ob}"` : ''}/></linearGradient>`;
    return `url(#${uid}-${id})`;
  };
  const mask = (id: string, black: string) => { defs += `<mask id="${uid}-${id}" maskUnits="userSpaceOnUse" ${FULL}><rect ${FULL} fill="#fff"/>${black}</mask>`; return ` mask="url(#${uid}-${id})"`; };
  const clip = (id: string, d: string, rest = '') => { defs += `<clipPath id="${uid}-${id}"><path d="${d}" clip-rule="evenodd"/>${rest}</clipPath>`; return ` clip-path="url(#${uid}-${id})"`; };
  const blur = (id: string, sd: number) => { defs += `<filter id="${uid}-${id}" filterUnits="userSpaceOnUse" ${FULL}><feGaussianBlur stdDeviation="${sd}"/></filter>`; return ` filter="url(#${uid}-${id})"`; };
  const G = (inner: string, attrs: string) => (attrs ? `<g${attrs}>${inner}</g>` : inner);
  const cutK = q.k ? P(q.k, '#000') : '';
  const grad = o.gradient && HEX.test(o.gradient.from) && HEX.test(o.gradient.to) ? lin('user', o.gradient.from, o.gradient.to, o.gradient.angle) : null;
  const main = grad ?? c1;
  const solidOpen = !q.b; // stroke-only glyphs need extra weight in solid styles
  // Masks are created on first use so unused defs never ship.
  const once = (on: unknown, id: string, black: () => string) => { let v: string | null = null; return () => (on ? (v ??= mask(id, black())) : ''); };
  const cutB = once(q.x || q.k, 'cut-main', () => cutK + (q.x && q.s ? P(q.s, '#000') : ''));
  const cutTop = once(q.k, 'cut-top', () => cutK);

  if (style === 'line' || style === 'outline' || style === 'outline-duo') {
    const second = style === 'outline-duo' ? (safeColor(o.color2, HEX.test(c1) ? light(c1, .5) : c1)) : main;
    const dim = style === 'outline-duo' && second === c1 ? ' opacity=".42"' : '';
    if (style === 'outline-duo' && !q.s && !q.d && !q.f) {
      if (q.o && q.b) { add('Main-Shape', 'body', G(S(q.b, ink('Main-Shape', main)), cutB())); add('Accent', 'detail', S(q.o, ink('Accent', second), sw, dim)); }
      else {
        const [near, far] = tones(q.o ?? q.b!);
        add('Secondary-Shape', 'secondary', G(S(near, ink('Secondary-Shape', second), sw, dim), cutB())); add('Main-Shape', 'body', G(S(far, ink('Main-Shape', main)), cutB()));
      }
    } else {
      add('Main-Shape', 'body', q.b && G(S(q.b, ink('Main-Shape', main)), cutB()), !q.b && q.o && S(q.o, ink('Main-Shape', main)));
      add('Secondary-Shape', 'secondary', q.s && G(S(q.s, ink('Secondary-Shape', second), sw, dim), cutTop()));
      add('Details', 'detail', (q.d || q.f) && G((q.d ? S(q.d, ink('Details', second), sw, dim) : '') + (q.f ? P(q.f, ink('Details', second), dim) : ''), cutTop()));
      if (q.b) add('Accent', 'detail', q.o && S(q.o, ink('Accent', main)));
    }
    add('Marks', 'detail', q.g && (style === 'outline' ? P(q.g, ink('Marks', main)) : P(q.g, ink('Marks', main))));
  } else if (style === 'fill' || style === 'fill-duo') {
    const duo = style === 'fill-duo', two = safeColor(o.color2, c1), low = duo && two === c1 ? ` opacity="${f(tone + .05)}"` : '';
    const holes = (q.d ? S(q.d, '#000', sw).replace(' pathLength="1"', '') : '') + (q.f ? P(q.f, '#000') : '');
    if (solidOpen) {
      const parts = duo ? tones(q.o!) : [];
      if (duo) { add('Secondary-Shape', 'secondary', S(parts[0], ink('Secondary-Shape', two), sw * 1.9, low)); add('Main-Shape', 'body', S(parts.slice(1).join(''), ink('Main-Shape', main), sw * 1.9)); }
      else add('Main-Shape', 'body', S(q.o!, ink('Main-Shape', main), sw * 1.9));
    } else if (duo) {
      const cut = q.k || q.s ? mask('knock', cutK + (q.s ? F(q.s, '#000', sw + 1.2) : '')) : '';
      if (!q.s && !q.d && !q.f && !q.o) {
        defs += `<clipPath id="${uid}-half"><rect x="12" y="-6" width="18" height="36"/></clipPath>`;
        add('Secondary-Shape', 'secondary', G(F(q.b!, ink('Secondary-Shape', two)), cut + low));
        add('Main-Shape', 'body', G(F(q.b!, ink('Main-Shape', main)), ` clip-path="url(#${uid}-half)"`));
      } else {
        const flip = !!q.s;
        add('Main-Shape', 'body', G(F(q.b!, ink('Main-Shape', two)), cut + low));
        add('Secondary-Shape', 'secondary', q.s && G(F(q.s, ink('Secondary-Shape', main)), holes ? mask('holes', cutK + holes) : cutTop()));
        if (!flip || q.d || q.f) add('Details', 'detail', (q.d || q.f) && G((q.d ? S(q.d, ink('Details', main), sw * 1.15) : '') + (q.f ? P(q.f, ink('Details', main)) : ''), q.s ? mask('cut-d', cutK + F(q.s, '#000')) : cutTop()));
        add('Accent', 'detail', q.o && S(q.o, ink('Accent', main), sw * 1.3));
      }
    } else {
      const sCut = q.s ? F(q.s, '#000', sw + 1.6) : '';
      const mb = cutK || holes || sCut ? mask('knock', cutK + holes + sCut) : '';
      add('Main-Shape', 'body', G(F(q.b!, ink('Main-Shape', main)), mb));
      add('Secondary-Shape', 'secondary', q.s && G(F(q.s, ink('Secondary-Shape', main), sw * .6), cutK || holes ? mask('knock-top', cutK + holes) : ''));
      add('Accent', 'detail', q.o && S(q.o, ink('Accent', main), sw * 1.3));
    }
    add('Marks', 'detail', q.g && P(q.g, ink('Marks', main)));
  } else if (style === 'duotone') {
    const two = safeColor(o.color2, c1), op = ` opacity="${f(tone * .8)}"`;
    if (q.b || q.s) add('Tint', 'body', G(P((q.b ?? '') , ink('Tint', two)) + (q.s ? P(q.s, ink('Tint', two)) : ''), cutTop() + op));
    else {
      // Strokes carry the two tones themselves: shaft and head, ring and hand. Nothing is drawn around them.
      const parts = tones(q.o!);
      add('Tint', 'secondary', S(parts[0], ink('Tint', two), sw * 1.4, ` opacity="${f(tone + .1)}"`)); add('Main-Shape', 'body', S(parts.slice(1).join(''), ink('Main-Shape', main), sw * 1.4));
    }
    add('Main-Shape', 'body', q.b && G(S(q.b, ink('Main-Shape', main)), cutB()));
    add('Secondary-Shape', 'secondary', q.s && G(S(q.s, ink('Secondary-Shape', main)), cutTop()));
    add('Details', 'detail', (q.d || q.f) && G((q.d ? S(q.d, ink('Details', main)) : '') + (q.f ? P(q.f, ink('Details', main)) : ''), cutTop()));
    if (q.b) add('Accent', 'detail', q.o && S(q.o, ink('Accent', main)));
    add('Marks', 'detail', q.g && P(q.g, ink('Marks', main)));
  } else if (style === 'pixel') {
    const n = o.pixels ?? 24, cells = pixelGrid(q, n), two = safeColor(o.color2, c1), low = two === c1;
    const body = gridPath(cells, n, [2]), sec = gridPath(cells, n, [3]);
    const crisp = ' shape-rendering="crispEdges"';
    add('Body-Pixels', 'body', body && P(body, ink('Body-Pixels', two), crisp + (low ? ' opacity=".22"' : '')));
    add('Secondary-Pixels', 'secondary', sec && P(sec, ink('Secondary-Pixels', two), crisp + (low ? ' opacity=".5"' : '')));
    add('Ink-Pixels', 'detail', P(gridPath(cells, n, [1, 4]), ink('Ink-Pixels', main), crisp));
  } else if (style === 'halftone') {
    const two = safeColor(o.color2, c1), dots = halftone(q, 2.5 - (o.density ?? .5) * 1.7, o.contrast ?? .5);
    const gap = q.b && (q.d || q.f) ? mask('screen-gap', (q.d ? S(q.d, '#000', sw * 2.6) : '') + (q.f ? F(q.f, '#000', 1.2) : '')) : '';
    add('Main-Dots', 'body', dots.b && G(P(dots.b, ink('Main-Dots', main), clip('dots', q.b!)), gap));
    add('Secondary-Dots', 'secondary', dots.s && G(P(dots.s, ink('Secondary-Dots', two), clip('dots-2', q.s!)), gap));
    add('Contour', 'body', q.b && G(S(q.b, ink('Contour', main), sw * .8), cutB()), q.s && G(S(q.s, ink('Contour', main), sw * .8), cutTop()));
    add('Details', 'detail', (q.d || q.f) && G((q.d ? S(q.d, ink('Details', main), sw * 1.2) : '') + (q.f ? P(q.f, ink('Details', main)) : ''), cutTop()), q.o && S(q.o, ink('Accent', main), q.b ? sw * 1.2 : sw * 1.6));
    if (!q.b) {
      // The screen is punched out of the stroke, so the pattern never leaves the silhouette.
      layers.pop(); defs += `<pattern id="${uid}-screen" width="1.25" height="1.25" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H1.250V1.250H0ZM.225 .625a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0Z" fill="${ink('Main-Shape', main)}" fill-rule="evenodd"/></pattern>`;
      const parts = tones(q.o!), solid = parts[1];
      add('Main-Dots', 'body', S(parts[0], `url(#${uid}-screen)`, sw * 2.3)); add('Main-Shape', 'secondary', solid && S(solid, ink('Main-Shape', main), sw * 1.7));
    }
    add('Marks', 'detail', q.g && P(q.g, ink('Marks', main)));
  } else if (style === 'color') {
    const a = ink('Main-Shape', grad ?? c1), b = ink('Secondary-Shape', c2), det = ink('Details', '#ffffff'), acc = ink('Accent', dark(c1, .35));
    if (solidOpen) {
      // One hue in two strengths. A second hue would suggest a second meaning.
      const parts = tones(q.o!), pale = ink('Secondary-Shape', safeColor(o.color2, light(c1, .42)));
      add('Secondary-Shape', 'secondary', S(parts[0], pale, sw * 1.9)); add('Main-Shape', 'body', S(parts[1], a, sw * 1.9));
      add('Marks', 'detail', q.g && P(q.g, acc));
    } else {
      add('Accent', 'detail', q.o && S(q.o, acc, sw * 1.25), q.g && P(q.g, acc));
      const sh = clip('shade', q.b!);
      add('Main-Shape', 'body', G(F(q.b!, a, 1), cutTop()));
      add('Shade', 'body', G(`<g${sh}><path d="M13.500-6H30V30H13.500Z" fill="${dark(c1, .5)}" opacity=".16" data-ink=""/></g>`, cutTop()));
      add('Secondary-Shape', 'secondary', q.s && G(F(q.s, b, 1), cutTop()));
      const onS = q.s ? dark(c1, .55) : det;
      add('Details', 'detail', (q.d || q.f) && G((q.d ? S(q.d, q.x ? ink('Details', onS) : det) : '') + (q.f ? P(q.f, q.x ? ink('Details', onS) : det) : ''), cutTop()));
      if (q.k) { const l = layers.shift()!; layers.push(l); }
    }
  } else if (style === 'layered') {
    const body = grad ?? lin('main', light(c1, .28), dark(c1, .12)), sec = lin('sec', light(c2, .45), c2), plate = dark(c1, .32);
    const sh = blur('shadow', 1);
    if (solidOpen) {
      add('Shadow', 'body', `<g transform="translate(0 1.200)" opacity=".26"${sh}>${S(q.o!, ink('Shadow', plate), sw * 2)}</g>`);
      add('Plate', 'body', `<g transform="translate(.7 .9)">${S(q.o!, ink('Plate', plate), sw * 2)}</g>`);
      add('Main-Shape', 'body', S(q.o!, ink('Main-Shape', body), sw * 2));
      add('Highlight', 'secondary', `<g transform="translate(-.35 -.5)">${S(q.o!, ink('Highlight', '#ffffff'), sw * .4, ' opacity=".6"')}</g>`);
      add('Marks', 'detail', q.g && P(q.g, ink('Marks', body)));
    } else {
      add('Shadow', 'body', G(`<g transform="translate(0 1.800)" opacity=".3"${sh}>${F(q.b!, ink('Shadow', plate), 0)}</g>`, cutTop()));
      add('Accent', 'detail', q.o && S(q.o, ink('Accent', plate), sw * 1.35), q.g && P(q.g, ink('Accent', plate)));
      add('Plate', 'body', G(`<g transform="translate(.6 1)">${F(q.b!, ink('Plate', plate), .8)}</g>`, cutTop()));
      add('Main-Shape', 'body', G(F(q.b!, ink('Main-Shape', body), .8), cutTop()));
      const c = clip('hl', q.b!);
      add('Highlight', 'body', G(`<g${c}><g transform="translate(0 .55)">${S(q.b!, ink('Highlight', '#ffffff'), 1.1, ' opacity=".5"')}</g></g>`, cutTop()));
      add('Secondary-Shape', 'secondary', q.s && G(`<g transform="translate(.4 .8)">${F(q.s, plate, .6, ' opacity=".45"')}</g>${F(q.s, ink('Secondary-Shape', sec), .6)}`, cutTop()));
      const dc = q.x ? dark(c1, .45) : '#ffffff';
      add('Details', 'detail', (q.d || q.f) && G((q.d ? (q.x ? '' : `<g transform="translate(0 .55)">${S(q.d, plate, sw, ' opacity=".5"')}</g>`) + S(q.d, ink('Details', dc)) : '') + (q.f ? P(q.f, ink('Details', dc)) : ''), cutTop()));
      if (q.k) { const i = layers.findIndex((l) => l.name === 'Accent'); if (i >= 0) layers.push(layers.splice(i, 1)[0]); }
    }
  } else if (style === 'glass') {
    // Glass is a material. Every layer below sits on, in or directly under a part of the drawing.
    const deep = dark(c1, .3), W = sw * 2.1;
    const pane = grad ?? lin('pane', light(c1, .42), c1, 60, .82, .95), rim = lin('rim', '#ffffff', '#ffffff', 60, .95, .12), sheen = lin('sheen', '#ffffff', '#ffffff', 60, .62, .06);
    const tube = grad ?? lin('tube', light(c1, .3), dark(c1, .05), 60, .9, .95), lit = lin('lit', '#ffffff', '#ffffff', 60, .9, .35);
    const rod = (d: string, w: string | number, on = 'Accent') => S(d, ink(on, tube), +w) + `<g transform="translate(-.2 -.38)">${S(d, lit, +w * .15)}</g>`;
    const bead = (d: string) => P(d, tube);
    if (solidOpen) {
      add('Controlled-Shadow', 'body', `<g transform="translate(0 .55)" opacity=".2">${S(q.o!, ink('Controlled-Shadow', deep), W)}</g>`);
      add('Main-Shape', 'body', S(q.o!, ink('Main-Shape', tube), W), q.g && bead(q.g));
      add('Internal-Reflection', 'body', `<g transform="translate(-.35 -.55)">${S(q.o!, ink('Internal-Reflection', lit), W * .15)}</g>`);
    } else {
      const nested = !!q.s && !q.x && contains(q), hasS = !!q.s && !nested, m = cutTop();
      const loose = () => add('Accent', 'detail', q.o && rod(q.o, sw * 1.45), q.g && bead(q.g));
      add('Controlled-Shadow', 'body', G(`<g transform="translate(0 .55)" opacity=".22">${F(q.b!, ink('Controlled-Shadow', deep), .8)}</g>`, m));
      if (!q.k) loose();
      const c = clip('body', q.b!);
      add('Main-Shape', 'body', G(P(q.b!, '#ffffff', ' opacity=".55"') + F(q.b!, ink('Main-Shape', pane), .8), m));
      // One reflection, cut by the silhouette, and a deeper lower edge where thick glass gathers colour.
      add('Glass-Surface', 'body', G(`<g${c}>${S(q.b!, ink('Glass-Surface', lin('depth', dark(c1, .2), dark(c1, .2), 60, .01, .42)), 1.8)}</g>`, m));
      add('Internal-Reflection', 'body', G(`<g${c}><path d="M-6-6H30V5.500C21 6 12 9 8 14.500 5 18.500 0 20-6 20Z" fill="${ink('Internal-Reflection', sheen)}" data-ink=""/></g>`, m));
      add('Edge-Highlight', 'body', G(`<g${c}>${S(q.b!, ink('Edge-Highlight', rim), 1.3)}</g>`, m));
      if (nested) add('Secondary-Shape', 'secondary', G(F(q.s!, ink('Secondary-Shape', lin('inset', '#ffffff', light(c1, .82), 60)), .4), m));
      if (hasS) {
        // The second part is a frosted pane, so the part behind it shows through softened.
        const cs = clip('front', q.s!), frost = lin('frosted', light(c1, .72), light(c1, .4), 60, .86, .84);
        add('Secondary-Shape', 'secondary', G(`<g transform="translate(0 .6)" opacity=".25">${P(q.s!, deep)}</g><g${cs}><path d="${q.s}" fill="#fff" fill-rule="evenodd" data-ink=""/><g${blur('frost', o.blur ?? 1.1)}>${F(q.b!, c1, .8)}</g><path d="${q.s}" fill="${ink('Secondary-Shape', frost)}" fill-rule="evenodd" data-ink=""/>${S(q.s!, '#ffffff', 1.1, ' opacity=".85"')}</g>`, m));
      }
      const pale = q.s ? flatten(q.s) : null, onPale = (x: string) => { if (!pale) return false; const p = flatten(x).flatMap((k) => k.pts); return inside(pale, p.reduce((a, v) => a + v[0], 0) / p.length, p.reduce((a, v) => a + v[1], 0) / p.length); };
      // Marks over a pale pane turn dark, marks over the tinted body stay white with a thin shade that keeps them readable.
      const paint = (d: string | undefined, draw: (d: string, col: string, w?: number, x?: string) => string) => { if (!d) return ''; if (q.x && q.s) return draw(d, ink('Details', deep)); const l = splitSubs(d), a = l.filter((x) => !onPale(x)).join(''), b = l.filter(onPale).join(''); return (a && `<g transform="translate(0 .45)" opacity=".4">${draw(a, deep)}</g>` + draw(a, ink('Details', '#ffffff'))) + (b && draw(b, ink('Details', deep))); };
      const marks = paint(q.d, S) + paint(q.f, (d, col) => P(d, col));
      add('Details', 'detail', marks && G(q.x ? marks : `<g${clip('marks', q.b!, q.s ? `<path d="${q.s}"/>` : '')}>${marks}</g>`, m));
      if (q.k) loose();
    }
  } else if (style === 'soft') {
    const base = light(c1, .22), body = grad ?? lin('main', light(c1, .5), base, 60), deep = dark(c1, .42), sec = lin('sec', light(c2, .78), light(c2, .42), 60);
    const sh = blur('shadow', .8), inn = blur('inner', .7);
    if (solidOpen) {
      add('Shadow', 'body', `<g transform="translate(0 1)" opacity=".26"${sh}>${S(q.o!, ink('Shadow', c1), sw * 2)}</g>`);
      add('Main-Shape', 'body', S(q.o!, ink('Main-Shape', body), sw * 2.2));
      add('Inner-Glow', 'secondary', `<g transform="translate(-.3 -.45)">${S(q.o!, ink('Inner-Glow', '#ffffff'), sw * .5, ' opacity=".5"')}</g>`);
      add('Marks', 'detail', q.g && P(q.g, ink('Marks', body)));
    } else {
      add('Shadow', 'body', G(`<g transform="translate(0 1)" opacity=".26"${sh}>${F(q.b!, ink('Shadow', c1), 0)}</g>`, cutTop()));
      add('Accent', 'detail', q.o && S(q.o, ink('Accent', light(c1, .1)), sw * 1.3), q.g && P(q.g, ink('Accent', light(c1, .1))));
      add('Main-Shape', 'body', G(F(q.b!, ink('Main-Shape', body), .8), cutTop()));
      const c = clip('in', q.b!);
      add('Inner-Glow', 'body', G(`<g${c}><g${inn}><g transform="translate(-.7 -1)">${S(q.b!, dark(c1, .15), 1.5, ' opacity=".5"')}</g><g transform="translate(.8 1)">${S(q.b!, ink('Inner-Glow', '#ffffff'), 1.5, ' opacity=".8"')}</g></g></g>`, cutTop()));
      add('Secondary-Shape', 'secondary', q.s && G(`<g transform="translate(0 .7)" opacity=".4"${blur('sdrop', .6)}>${F(q.s, c1, 0)}</g>${F(q.s, ink('Secondary-Shape', sec), .5)}`, cutTop()));
      add('Details', 'detail', (q.d || q.f) && G((q.d ? S(q.d, ink('Details', deep)) : '') + (q.f ? P(q.f, ink('Details', deep)) : ''), cutTop()));
      if (q.k) { const i = layers.findIndex((l) => l.name === 'Accent'); if (i >= 0) layers.push(layers.splice(i, 1)[0]); }
    }
  } else if (style === '3d') {
    const face = grad ?? lin('face', light(c1, .34), c1, 45), side = dark(c1, .42), sec = lin('sec', light(c2, .4), c2, 45), side2 = dark(c2, .38);
    // Depth follows thickness: a body is a block, a stroke is a thin bar. Both fall the same way.
    const size = q.b ? Math.max(...splitSubs(q.b).map(bounds).map(([a, b, c, d]) => Math.min(c - a, d - b))) : 12, k = Math.min(1, Math.max(.4, size / 13));
    const N = 7, ex = (m: (i: number) => string, dx = .2 * k, dy = .3 * k) => Array.from({ length: N }, (_, i) => `<g transform="translate(${f((N - i) * dx)} ${f((N - i) * dy)})">${m(i)}</g>`).join('');
    const shift = (s: string) => `<g transform="translate(.3 -.1) scale(.94)">${s}</g>`;
    if (solidOpen) {
      add('Extrusion', 'body', shift(ex(() => S(q.o!, ink('Extrusion', side), sw * 1.8), .1, .15) + (q.g ? ex(() => P(q.g!, side), .1, .15) : '')));
      add('Face', 'body', shift(S(q.o!, ink('Face', face), sw * 1.8) + (q.g ? P(q.g, face) : '')));
      add('Edge-Light', 'secondary', shift(`<g transform="translate(-.45 -.45)">${S(q.o!, ink('Edge-Light', '#ffffff'), sw * .35, ' opacity=".65"')}</g>`));
    } else {
      const m = cutTop(); const accent = q.o || q.g ? shift(ex(() => (q.o ? S(q.o, side, sw * 1.35) : '') + (q.g ? P(q.g, side) : ''), .1, .15) + (q.o ? S(q.o, ink('Accent', face), sw * 1.35) : '') + (q.g ? P(q.g, face) : '')) : '';
      if (!q.k) add('Accent', 'detail', accent);
      add('Extrusion', 'body', shift(ex(() => G(F(q.b!, ink('Extrusion', side), .8), m))));
      add('Face', 'body', shift(G(F(q.b!, ink('Face', face), .8), m)));
      const c = clip('edge', q.b!);
      add('Edge-Light', 'body', shift(G(`<g${c}><g transform="translate(.35 .35)">${S(q.b!, ink('Edge-Light', '#ffffff'), .9, ' opacity=".6"')}</g></g>`, m)));
      add('Secondary-Shape', 'secondary', q.s && shift(`<g transform="translate(-.2 -.3)">${G(Array.from({ length: 4 }, (_, i) => `<g transform="translate(${f((4 - i) * .14)} ${f((4 - i) * .21)})">${F(q.s!, side2, .6)}</g>`).join('') + F(q.s, ink('Secondary-Shape', sec), .6), m)}</g>`));
      const dc = q.x ? dark(c2, .6) : '#ffffff';
      add('Details', 'detail', (q.d || q.f) && shift(`<g transform="translate(${q.s ? '-.2 -.3' : '0 0'})">${G((q.d ? `<g transform="translate(.25 .4)">${S(q.d, side, sw, ' opacity=".45"')}</g>` + S(q.d, ink('Details', dc)) : '') + (q.f ? P(q.f, ink('Details', dc)) : ''), m)}</g>`));
      if (q.k) add('Accent', 'detail', accent);
    }
  }
  for (const l of layers) l.name = layerName(glyph.id, l.name, !!glyph.base);
  return { layers, defs, c1, c2 };
}
export const partsOf = (layers: Layer[]) => new Set<Part>(layers.map((l) => l.part));

/** Wraps the drawn pieces a motion aims at, so each can move alone. Returns the names of the pieces found. */
function isolate(layers: Layer[], q: Shape, mo: Motion, uid: string, found: Set<string>, glass: boolean): Layer[] {
  const want = new Set(mo.tracks.map((t) => t.part).filter((x) => /^[bsdofg]\d+$/.test(x))); if (!want.size) return layers;
  const map = new Map<string, string>(), own = new Map<string, string>(), status = q.k; if (status) for (const k of ['o', 'g'] as const) if (q[k]) splitSubs(q[k]!).forEach((x, i) => own.set(x, `${k}${i}`)); for (const k of ['g', 'f', 'o', 'd', 's', 'b'] as const) if (q[k] && !(status && (k === 'o' || k === 'g')) && !(glass && q.b && (k === 'b' || k === 's'))) splitSubs(q[k]!).forEach((x, i) => map.set(x, `${k}${i}`));
  // A glass body and its reflections share one silhouette, so they only ever move together.
  return layers.map((l) => (!glass && /-Highlight$/.test(l.name) && /clip-path/.test(l.markup) ? l : { ...l, markup: ((map) => l.markup.replace(/<path d="([^"]+)"([^>]*)\/>/g, (all, d: string, rest: string) => { const l2 = splitSubs(d), names = l2.map((x) => map.get(x)); if (names.some((n) => !n) || !names.some((n) => want.has(n!))) return all; return l2.map((x, i) => { const n = names[i]!, p = `<path d="${x}"${rest}/>`; if (!want.has(n)) return p; found.add(n); return `<g class="${uid}-${n}">${p}</g>`; }).join(''); }))(/data-status/.test(l.markup) ? own : map) }));
}
const dashed = (mk: string, v: number) => mk.replace(/ pathLength="1"/g, ` pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${f(1 - v)}"`).replace(/ data-ink=""/g, ` fill-opacity="${f(v)}" stroke-opacity="${f(v)}"`);
/** Render a complete SVG document string. */
export function renderIcon(glyph: Pick<Glyph, 'id' | 'name' | 'category' | 'shape' | 'base'>, o: RenderOptions = {}): string {
  const uid = (o.uid ?? `lm-${glyph.id}`).replace(/[^\w-]/g, ''), built = buildLayers(glyph, { ...o, uid });
  let { layers, defs } = built;
  if (o.order?.length) { const rank = o.order.map((n) => roleOf(glyph.id, n)); layers = [...layers].sort((a, b) => { const i = rank.indexOf(roleOf(glyph.id, a.name)), j = rank.indexOf(roleOf(glyph.id, b.name)); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); }); }
  const edit = (n: string) => o.layers?.[n] ?? o.layers?.[roleOf(glyph.id, n)];
  const has = new Set<string>(partsOf(layers)), mo = o.motion ?? null; if (mo) layers = isolate(layers, clean(glyph.shape), mo, uid, has, o.style === 'glass');
  const live = mo ? resolveTracks(mo, has) : [], pose: Pose | null = mo && o.time !== undefined ? poseAt(mo, has, o.time) : null;
  const css = mo && !pose ? motionCss(mo, has, uid, { trigger: o.trigger }) : '';
  const drawn = pose?.all?.draw;
  let body = layers.filter((l) => !edit(l.name)?.hidden).map((l) => {
    const op = edit(l.name)?.opacity;
    let mk = l.markup;
    if (drawn !== undefined) mk = dashed(mk, drawn);
    if (pose) mk = mk.replace(new RegExp(`<g class="${uid}-([bsdofg]\\d+)">(<path[^>]*/>)</g>`, 'g'), (_, n: string, p: string) => `<g${poseAttrs(pose[n], originOf(live, n, mo!))}>${pose[n]?.draw !== undefined ? dashed(p, pose[n]!.draw!) : p}</g>`);
    const inner = mo ? `<g class="${uid}-${l.part}"${pose ? poseAttrs(pose[l.part], originOf(live, l.part, mo)) : ''}>${mk}</g>` : mk;
    return `<g id="${uid}-${l.name}"${op !== undefined && op < 1 ? ` opacity="${f(op)}"` : ''}>${inner}</g>`;
  }).join('');
  if (!css && !pose) body = body.replace(/ (pathLength="1"|data-ink="")/g, '');
  else if (!live.some((k) => k.prop === 'draw')) body = body.replace(/ (pathLength="1"|data-ink="")/g, '');
  if (mo) body = `<g class="${uid}-all"${pose ? poseAttrs(pose.all, originOf(live, 'all', mo)) : ''}>${body}</g>`;
  if (o.shadow) { defs += `<filter id="${uid}-ds" filterUnits="userSpaceOnUse" ${FULL}><feDropShadow dx="0" dy="${f(o.shadow * .5)}" stdDeviation="${f(o.shadow * .5)}" flood-color="#0b0b24" flood-opacity=".32"/></filter>`; body = `<g filter="url(#${uid}-ds)">${body}</g>`; }
  if (o.blur && (o.style ?? 'line') !== 'glass') { defs += `<filter id="${uid}-bl" filterUnits="userSpaceOnUse" ${FULL}><feGaussianBlur stdDeviation="${f(o.blur)}"/></filter>`; body = `<g filter="url(#${uid}-bl)">${body}</g>`; }
  if (o.rotate) body = `<g transform="rotate(${f(o.rotate)} 12 12)">${body}</g>`;
  const pad = o.padding ?? 0, vb = `${f(-pad)} ${f(-pad)} ${f(24 + pad * 2)} ${f(24 + pad * 2)}`;
  const bg = safeColor(o.background, '');
  const rect = bg ? `<g id="${uid}-Container"><rect x="${f(-pad)}" y="${f(-pad)}" width="${f(24 + pad * 2)}" height="${f(24 + pad * 2)}" rx="${f(o.radius ?? 0)}" fill="${bg}"/></g>` : '';
  const size = o.size ?? 24;
  return `<svg${o.xmlns === false ? '' : ' xmlns="http://www.w3.org/2000/svg"'} id="${uid}" width="${f(size)}" height="${f(size)}" viewBox="${vb}" fill="none"${mo ? ' overflow="visible"' : ''}${o.opacity !== undefined && o.opacity < 1 ? ` opacity="${f(o.opacity)}"` : ''}${o.title ? ` role="img" aria-label="${esc(o.title)}"` : ' aria-hidden="true"'}>${css ? `<style>${css}</style>` : ''}${defs ? `<defs>${tidyAttrs(defs)}</defs>` : ''}${rect}${tidyAttrs(body)}</svg>`;
}
const tidyAttrs = (s: string) => s.replace(/ data-status=""/g, '').replace(/(\d\.\d*?)0+(?=[\s)"a-zA-Z-])/g, '$1').replace(/(\d)\.(?=[\s)"a-zA-Z-])/g, '$1');
