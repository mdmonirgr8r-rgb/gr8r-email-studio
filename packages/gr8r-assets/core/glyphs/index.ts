import type { Authored, Glyph, Shape } from '../types';
import { c, place, shift } from '../geom';
import { splitSubs } from '../path';
import { A } from './a';
import { B } from './b';
import { C } from './c';
import { ASSIGN } from './assign';
import { TOO_CLOSE } from './clash';
import { D } from './d';
import { E } from './e';
import { F } from './f';
import { G } from './g';
import { FRAMES } from './frames';
import { HOST_CLASS } from './hosts';
import { MARKS, type Mark } from './marks';

const VERSION = '1.0.0';
/** Badges sit in a 6-unit box centred on 18,18. Hosts are cut back so the badge keeps clear space. */
const BADGE: Record<string, { o?: string; g?: string; tags: string; verb: string; anim: string; sound: string }> = {
  plus: { o: 'M18 14.700v6.600M14.700 18h6.600', tags: 'add new create', verb: 'with an add badge', anim: 'twist:o', sound: 'add' },
  minus: { o: 'M14.700 18h6.600', tags: 'remove subtract', verb: 'with a remove badge', anim: 'slide:o:1', sound: 'remove' },
  check: { o: 'M14.500 18.200l2.500 2.500 4.500-5', tags: 'done verified approved success', verb: 'with a confirmed badge', anim: 'draw:o', sound: 'success' },
  x: { o: 'M15.500 15.500l5 5M20.500 15.500l-5 5', tags: 'cancel delete error failed', verb: 'with a failed badge', anim: 'shake:o', sound: 'error' },
  alert: { o: 'M18 14.200v3.800', g: c(18, 20.700, 1), tags: 'warning attention important', verb: 'with a warning badge', anim: 'flash:o', sound: 'warning' },
  up: { o: 'M18 21.500V14.700M15 17.500l3-3 3 3', tags: 'upload send increase', verb: 'with an upload badge', anim: 'go-u:o', sound: 'upload' },
  down: { o: 'M18 14.500v6.800M15 18.500l3 3 3-3', tags: 'download receive save', verb: 'with a download badge', anim: 'go-d:o', sound: 'download' },
  lock: { o: 'M16.300 17.500v-1.300a1.700 1.700 0 0 1 3.400 0v1.300', g: 'M15.500 17.300h5a.8.8 0 0 1 .8.8v2.600a.8.800 0 0 1-.8.800h-5a.8.8 0 0 1-.8-.800v-2.600a.8.8 0 0 1 .8-.8Z', tags: 'secure private protected', verb: 'with a lock badge', anim: 'pulse:g', sound: 'lock' },
};
const HOSTS: Record<string, string> = {
  folder: 'plus minus check x alert up down lock', file: 'plus minus check x alert up down lock',
  calendar: 'plus minus check x alert', mail: 'plus minus check x alert', cloud: 'plus check x alert up down lock',
  database: 'plus minus check x alert up down lock', message: 'plus check x alert', user: 'minus check x alert up down lock',
  image: 'plus minus check x up down', bell: 'plus minus check x', bookmark: 'plus minus check x', cart: 'plus minus check x',
  bag: 'plus minus check x', 'map-pin': 'plus minus check x', server: 'plus minus check x alert up down lock',
  smartphone: 'plus check x alert up down lock', laptop: 'check x alert lock', package: 'plus minus check x up down',
  book: 'plus minus check x', clipboard: 'plus check x', globe: 'plus check x alert lock', home: 'plus check x lock',
  video: 'plus check x', music: 'plus minus check x', tag: 'plus minus check x', 'credit-card': 'plus minus check x lock',
  clock: 'plus check x alert', heart: 'plus minus check x', wallet: 'plus check x', key: 'plus check x',
};
const SPELL: Record<string, string> = { wifi: 'Wi-Fi', tshirt: 'T-shirt', 'printer-3d': '3D Printer', 'e-reader': 'E-reader', 'u-turn': 'U-turn', 'i-beam': 'I-beam', 'x-ray': 'X-ray' };
const title = (id: string) => SPELL[id] ?? id.split('-').map((w) => (/^(ai|qr|vr|id|tv|usb|nfc|dna|cpu|ufo|api|rss|cctv|atm|sim|ram|ev|vpn)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(' ');

/** Optical centring found by the QA pass: drawings whose ink sat more than 1.3 units off the middle. */
const NUDGE: Record<string, [number, number]> = { 'barrier-gate': [0, -1.5], 'area-chart': [0, -1.5], 'u-turn': [2, 0], rainbow: [0, -1.5], faucet: [1.25, -1.5], 'desk-lamp': [-1.5, 0], conveyor: [0, -1.5], caliper: [0, 1.75], pulley: [1.5, 0], 'concierge-bell': [0, -1.5], 'spray-bottle': [-1.5, 0] };
const centre = (id: string, q: Shape): Shape => { const m = NUDGE[id]; return m ? { ...q, ...Object.fromEntries((['b', 's', 'd', 'o', 'f', 'g'] as const).filter((k) => q[k]).map((k) => [k, shift(q[k]!, ...m)])) } : q; };

/** Statuses that make sense for each kind of thing. Hosts are listed in hosts.ts, which `npm run hosts` measures. */
const STATUS: Record<string, string> = {
  data: 'plus minus check x alert lock up down refresh search edit link share star heart clock question gear user dollar play pause code right left',
  item: 'plus minus check x alert lock up down refresh search edit link share star heart clock question gear user dollar',
  device: 'plus minus check x alert lock refresh search gear question info bolt wifi link pause play star heart clock user up down',
  place: 'plus minus check x alert lock search star heart clock question user dollar key', vehicle: 'plus minus check x alert lock clock search refresh bolt dollar star heart question gear user',
  product: 'plus minus check x star heart search dollar percent question alert clock', living: 'plus minus check x heart star search alert question',
};
/** Room for a status: a round bite that runs out to the corner, so no crumbs of the base are left beside it. */
const ROOM = 'M12.920 19.500A5.300 5.300 0 0 1 19.500 12.920V12.400H30V30H12.400V19.500Z';
const SAY: Record<string, string> = { plus: 'add', minus: 'remove', check: 'confirmed', x: 'failed or cancelled', alert: 'needs attention', lock: 'locked', up: 'upload', down: 'download', refresh: 'sync or renew', search: 'search', edit: 'edit', link: 'link', share: 'share', star: 'favorite', heart: 'liked', clock: 'scheduled or recent', question: 'help', info: 'details', gear: 'settings', user: 'personal or assigned', dollar: 'price or cost', play: 'start', pause: 'paused', code: 'developer', right: 'export', left: 'import', bolt: 'fast or charging', wifi: 'connected', percent: 'discount', key: 'access' };
/** Where a symbol's pieces sit once they are added to a drawing that already has marks of its own. */
const aim = (m: Mark, d: string, f: string, d0: number, f0: number) => { const n = m.d ? splitSubs(m.d).length : 0, k = m.f ? splitSubs(m.f).length : 0; return `${m.move}:${[n && `${d}${d0}-${d0 + n - 1}`, k && `${f}${f0}-${f0 + k - 1}`].filter(Boolean).join('+')}`; };
/** Artwork is put together when it is first needed, so ten thousand icons load as quickly as a few hundred. */
const lazy = (g: Omit<Glyph, 'shape'>, make: () => Shape): Glyph => { let q: Shape | undefined; return Object.defineProperty(g, 'shape', { enumerable: true, configurable: true, get: () => (q ??= make()) }) as Glyph; };
const said = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !/^(that|with|about|shows|made)$/.test(w));
const marks = new Map(MARKS.map((m) => [m.id, m]));
function compose(out: Glyph[], byId: Map<string, Glyph>) {
  const add = (g: Glyph) => { if (byId.has(g.id)) return; byId.set(g.id, g); out.push(g); };
  for (const g of out) byId.set(g.id, g);
  for (const fr of FRAMES) { const [x, y, k] = fr.at, d0 = fr.shape[fr.free ? 'o' : 'd'] ? splitSubs(fr.shape[fr.free ? 'o' : 'd']!).length : 0, f0 = fr.shape[fr.free ? 'g' : 'f'] ? splitSubs(fr.shape[fr.free ? 'g' : 'f']!).length : 0, own = fr.name.toLowerCase().split(' '), kin = fr.category.toLowerCase().split(/[^a-z]+/).filter(Boolean), not = new Set((fr.not ?? '').split(' ')); for (const m of MARKS) {
    if (!fr.g.includes(m.g) || not.has(m.id) || CLASH.has(`${fr.id}-${m.id}`)) continue; const q = fr.shape, D = fr.free ? 'o' : 'd', F = fr.free ? 'g' : 'f';
    const shape = (): Shape => ({ ...q, [D]: [q[D], m.d && place(m.d, x, y, k)].filter(Boolean).join('') || undefined, [F]: [q[F], m.f && place(m.f, x, y, k)].filter(Boolean).join('') || undefined }), tags = [...new Set([...m.tags.split(' '), ...m.topic.toLowerCase().split(' ').filter((w) => w.length > 2), ...own])];
    add(lazy({ id: `${fr.id}-${m.id}`, name: `${fr.name} ${title(m.id)}`, category: fr.category, tags, keywords: [...new Set([m.id, ...tags, ...m.place.toLowerCase().split(' '), ...kin, ...said(fr.say(m))])], description: `${fr.say(m)}.`, anim: aim(m, D, F, d0, f0), sound: m.sound, version: '2.0.0', kind: 'pair', frame: fr.id }, shape));
  } }
  for (const [kind, ids] of Object.entries(HOST_CLASS)) for (const id of ids.split(' ')) { const h = byId.get(id); if (!h) throw new Error(`Unknown host ${id}`); for (const key of (STATUS[kind] ?? '').split(' ').filter(Boolean)) {
    if (CLASH.has(`${id}-${key}`)) continue; const m = marks.get(key)!, tags = [...h.tags.slice(0, 3), ...m.tags.split(' ')];
    const shape = (): Shape => ({ ...h.shape, k: ROOM, ho: h.shape.o, hg: h.shape.g, o: m.d && place(m.d, 18, 18, .74), g: m.f && place(m.f, 18, 18, .74) });
    add(lazy({ id: `${id}-${key}`, name: `${h.name} ${title(key)}`, category: h.category, tags, keywords: [...new Set([...id.split('-'), key, ...tags, ...SAY[key].split(' ')])], description: `${h.name}: ${SAY[key]}.`, anim: aim(m, 'o', 'g', 0, 0), sound: m.sound, version: '2.0.0', base: id, kind: 'badge' }, shape));
  } }
}
/** Pairs that would repeat a drawing the library already has. Found by the near-duplicate scan. */
const CLASH = new Set<string>([...TOO_CLOSE.split(' '), ...'coin-dollar money-bag-dollar banknote-dollar piggy-bank-dollar receipt-dollar invoice-dollar user-user lock-lock key-key heart-heart terminal-code window-code-code id-badge-user passport-user calendar-clock punch-clock-clock watch-clock postage-stamp-gear postage-stamp-up postage-stamp-down puzzle-gear flag-gear cookie-edit cookie-link cookie-up cookie-down globe-dollar bell-dollar monitor-sparkle square-sparkle seal-sparkle bottle-virus'.split(' ')]);

function build(): Glyph[] {
  const out: Glyph[] = [];
  const groups: Record<string, Authored[]> = { ...A, ...B, ...C };
  for (const [k, v] of [...Object.entries(D), ...Object.entries(E), ...Object.entries(F), ...Object.entries(G)]) groups[k] = [...(groups[k] ?? []), ...v];
  for (const [category, list] of Object.entries(groups))
    for (const [id, tagStr, shape, ownMove, ownSound] of list) {
      const [anim, sound] = ASSIGN.get(id) ?? [ownMove, ownSound]; if (!anim || !sound) throw new Error(`${id} needs a motion and a sound`);
      const tags = tagStr.split(' ');
      out.push({
        id, name: title(id), category, tags, keywords: [...new Set([...id.split('-'), ...tags, ...category.toLowerCase().split(/[^a-z]+/).filter(Boolean)])],
        description: `${title(id)} icon for ${category.toLowerCase()} interfaces. Works for ${tags.slice(0, 3).join(', ')}.`,
        shape: centre(id, shape), anim, sound, version: VERSION, kind: 'glyph',
      });
    }
  const byId = new Map(out.map((g) => [g.id, g]));
  for (const [hostId, badges] of Object.entries(HOSTS)) {
    const h = byId.get(hostId);
    if (!h) throw new Error(`Unknown host ${hostId}`);
    for (const key of badges.split(' ')) {
      const b = BADGE[key];
      const id = `${hostId}-${key}`;
      if (byId.has(id)) continue;
      const shape: Shape = { ...h.shape, k: ROOM };
      // The base keeps its own free strokes, so it looks the same with and without a status.
      shape.ho = h.shape.o; shape.hg = h.shape.g;
      shape.o = b.o;
      shape.g = b.g;
      const tags = [...h.tags.slice(0, 3), ...b.tags.split(' ')];
      out.push({ id, name: `${h.name} ${title(key)}`, category: h.category, tags, keywords: [...new Set([...id.split('-'), ...tags])], description: `${h.name} icon ${b.verb}.`, shape, anim: b.anim, sound: b.sound, version: '1.1.0', base: hostId, kind: 'badge' });
    }
  }
  compose(out, byId);
  return out;
}
export const GLYPHS: Glyph[] = build();
export const GLYPH_MAP = new Map(GLYPHS.map((g) => [g.id, g]));
export const CATEGORIES = [...new Set(GLYPHS.map((g) => g.category))];
