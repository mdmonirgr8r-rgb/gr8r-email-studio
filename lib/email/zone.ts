/** Times on the clock of a place. A date without a zone means something else in every city, so a countdown keeps both. */
export const ZONE = /^[A-Za-z][\w+-]*(\/[\w+-]+){0,2}$/;
export const goodZone = (z: string) => { try { new Intl.DateTimeFormat('en', { timeZone: z }); return ZONE.test(z); } catch { return false; } };
const parts = (ms: number, z: string) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(ms).map((x) => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second); };
/** What the clock shows there, as `2026-12-31T18:00`. */
export const wall = (iso: string, z: string) => new Date(parts(Date.parse(iso), z)).toISOString().slice(0, 16);
/** The moment when the clock there shows this. Two steps settle the hours around a change to summer time. */
export function moment(local: string, z: string): number { const want = Date.parse(`${local.length === 16 ? `${local}:00` : local}Z`); if (Number.isNaN(want)) return NaN; let at = want; for (let i = 0; i < 2; i++) at += want - parts(at, z); return at; }
/** Reads the date that a mailing list has for one reader. A date alone lasts until the end of that day. Anything else is NaN. */
export function readDate(s: string, z: string): number {
  const v = s.trim().replace(/\s+/g, ' '), m = /^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d)(:\d\d)?(?:\.\d+)?)?$/.exec(v); if (m) return moment(`${m[1]}T${m[2] ? `${m[2]}${m[3] ?? ':00'}` : '23:59:59'}`, z);
  if (/^\d{10}$/.test(v)) return +v * 1000; if (/^\d{13}$/.test(v)) return +v; return /^\d{4}-\d\d-\d\dT.*(Z|[+-]\d\d:?\d\d)$/.test(v.replace(/ (\d\d:?\d\d)$/, '+$1')) ? Date.parse(v.replace(/ (\d\d:?\d\d)$/, '+$1')) : NaN;
}
export const sayTime = (iso: string, z?: string) => (z && goodZone(z) ? `${new Date(iso).toLocaleString('en', { timeZone: z, dateStyle: 'medium', timeStyle: 'short' })}, ${z.replace(/_/g, ' ')}` : new Date(iso).toUTCString());
