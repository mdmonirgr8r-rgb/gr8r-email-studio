import type { Glyph } from './types';
import { shapePrint, similarity, fingerprint } from './raster';
import type { Pt } from './path';
/** Concept groups: a query for any member also reaches icons tagged with the others. */
const CONCEPTS = [
  'delete remove trash bin erase discard', 'settings preferences options configure gear adjust', 'person user account profile avatar people human', 'money cash currency payment coin dollar pay finance salary',
  'buy shop purchase cart checkout order store', 'message chat talk comment conversation speak', 'mail email letter inbox envelope newsletter', 'success done complete check confirm approved verified',
  'error problem failure warning alert danger issue broken', 'secure safe protect lock private security privacy', 'find search lookup discover explore locate', 'love like favorite heart romance', 'picture photo image gallery screenshot',
  'time clock schedule hour deadline late wait', 'grow growth increase rise profit up success', 'fall decrease decline loss down', 'fast speed quick instant lightning performance', 'idea lightbulb creative insight inspiration think',
  'code developer programming software engineering', 'cloud server hosting backend infrastructure deploy', 'phone mobile call smartphone cell', 'home house building property estate', 'travel trip vacation holiday journey flight',
  'eat food restaurant meal hungry dinner lunch', 'drink beverage thirsty cafe bar', 'learn study education school course teach', 'health medical doctor hospital medicine sick', 'music audio sound song listen',
  'video film movie watch cinema stream', 'win award prize achievement trophy champion', 'game play gaming fun', 'nature plant green eco environment sustainable', 'weather forecast climate', 'connect network link integration api',
  'write edit text compose draft', 'download save get export', 'upload send publish import', 'hide invisible secret private', 'ai artificial intelligence magic automation robot generate', 'data analytics statistics chart report insights metrics', 'team group collaboration together community',
  'cold winter snow ice freeze', 'hot fire warm summer trending', 'location place map address where', 'car vehicle drive transport', 'announce broadcast marketing promote campaign', 'gift present birthday celebrate party', 'help support question assistance', 'exit leave logout quit close', 'menu navigation list more',
].map((s) => s.split(' '));
const stem = (w: string) => w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '');
/** Edit distance with adjacent swaps, abandoned once it passes `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let two: number[] = [], one = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const row = [i]; for (let j = 1; j <= b.length; j++) { const c = a[i - 1] === b[j - 1] ? 0 : 1; row[j] = Math.min(row[j - 1] + 1, one[j] + 1, one[j - 1] + c); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1); } if (Math.min(...row) > max) return max + 1; two = one; one = row; }
  return one[b.length];
}
/** Nearest word the library knows. Short words are left alone, since one letter changes their meaning. */
function correct(w: string, vocab: Set<string>): string {
  if (w.length < 4 || vocab.has(w)) return w;
  let best = w, d = w.length < 6 ? 2 : 3; for (const v of vocab) { const n = distance(w, v, d - 1); if (n < d) { d = n; best = v; } } return best;
}
export interface SearchOptions { category?: string; kind?: Glyph['kind']; limit?: number }
/** Ranked keyword search with concept expansion. Deterministic and shared by the app, API and MCP server. */
export function searchGlyphs(list: Glyph[], query: string, o: SearchOptions = {}): Glyph[] {
  const hit = match(list, query, o); if (hit.length || !query.trim()) return hit;
  const vocab = new Set([...CONCEPTS.flat(), ...list.flatMap((g) => [...g.id.split('-'), ...g.keywords])]), fixed = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map((w) => correct(w, vocab)).join(' ');
  return fixed === query.toLowerCase().trim() ? hit : match(list, fixed, o);
}
function match(list: Glyph[], query: string, o: SearchOptions): Glyph[] {
  const pool = list.filter((g) => (!o.category || g.category === o.category) && (!o.kind || g.kind === o.kind));
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !/^(a|an|the|icon|icons|of|for|with|to|my|and)$/.test(w));
  if (!words.length) return o.limit ? pool.slice(0, o.limit) : pool;
  const related = words.map((w) => new Set(CONCEPTS.filter((c) => c.includes(w) || c.some((x) => stem(x) === stem(w))).flat()));
  const rank = (strict: boolean) => pool.map((g) => {
    let score = 0;
    const id = g.id.split('-');
    for (let i = 0; i < words.length; i++) {
      const w = words[i], sw = stem(w);
      let s = 0;
      if (g.id === w) s = 100;
      else if (id[0] === w) s = 70;
      else if (id.includes(w)) s = 55;
      else if (w.length > 1 && id.some((x) => x.startsWith(w))) s = 45;
      else if (g.keywords.includes(w)) s = 36;
      else if (g.keywords.some((k) => stem(k) === sw)) s = 30;
      else if (w.length > 2 && g.keywords.some((k) => k.startsWith(w))) s = 22;
      else if (g.kind === 'glyph' && related[i].size) { const n = g.keywords.filter((k) => related[i].has(k)).length; if (n) s = 8 + n * 3; }
      if (!s) { if (strict) return { g, score: 0 }; continue; }
      score += s;
    }
    if (!score) return { g, score };
    return { g, score: score - (g.kind === 'badge' ? 6 : g.kind === 'pair' ? 4 : 0) - id.length };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  // Every word should match. If nothing satisfies that, fall back to the best partial matches.
  let scored = rank(true);
  if (!scored.length && words.length > 1) scored = rank(false);
  const out = scored.map((x) => x.g);
  return o.limit ? out.slice(0, o.limit) : out;
}
/** Draw-to-search: rank icons by ink overlap with the user's strokes. */
export function searchByShape(list: Glyph[], strokes: Pt[][], limit = 60): Glyph[] {
  const usable = strokes.filter((s) => s.length > 1);
  if (!usable.length) return [];
  const f = fingerprint([usable.map((pts) => ({ pts, closed: false }))]);
  return list.filter((g) => g.kind === 'glyph').map((g) => ({ g, s: similarity(f, shapePrint(g.shape)) })).sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.g);
}
