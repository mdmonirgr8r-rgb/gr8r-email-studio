import { z } from 'zod';
/* What the browser and the server both know about people, segments and forms. */
export const STATUSES = { active: 'Subscribed', waiting: 'Not confirmed yet', left: 'Unsubscribed', bounced: 'Address does not work', complained: 'Marked as spam' } as const;
export type ContactStatus = keyof typeof STATUSES;
export const SOURCES = { import: 'File', form: 'Sign up form', hand: 'Added by hand' } as const;
export interface Contact { id: string; email: string; first_name: string; last_name: string; company: string; data: Record<string, string>; tags: string[]; status: ContactStatus; source: keyof typeof SOURCES; sourceNote: string; consentAt: string; createdAt: string }
/** An address the way it is compared: without spaces, in small letters. */
export const tidy = (s: string) => s.trim().replace(/^mailto:/i, '').replace(/^<|>$/g, '').toLowerCase();
export const isEmail = (s: string) => s.length <= 254 && /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(s) && s.indexOf('@') <= 64;
const TYPOS: Record<string, string> = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmaill.com': 'gmail.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'iclod.com': 'icloud.com', 'icloud.con': 'icloud.com' };
/** What was probably meant, when the part after the @ is a known slip. */
export const meant = (s: string): string | null => { const [a, d] = s.split('@'), t = TYPOS[d]; return t ? `${a}@${t}` : null; };
export const tagName = z.string().trim().min(1).max(40).regex(/^[^,;|]+$/, 'A tag has no commas');
/** The name of a field of the person's own, as it is written in a merge tag. */
export const fieldName = (s: string) => s.trim().toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^(?=\d)/, 'f_').slice(0, 40);
/* Files. A small reader for CSV: quotes, line breaks inside of quotes, and commas, semicolons or tabs. */
export function readCsv(text: string): string[][] {
  const s = text.replace(/^\uFEFF/, ''), first = s.slice(0, s.search(/\r?\n|$/)), count = (c: string) => first.split(c).length, sep = [',', ';', '\t'].reduce((a, b) => (count(b) > count(a) ? b : a)), rows: string[][] = []; let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"' && !cell.trim()) { q = true; cell = ''; } else if (c === sep) { row.push(cell.trim()); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell.trim()); cell = ''; if (row.some(Boolean)) rows.push(row); row = []; } else cell += c; }
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); return rows;
}
export type Target = 'email' | 'first_name' | 'last_name' | 'company' | 'tags' | 'consent' | 'skip' | 'own';
const GUESS: [Target, RegExp][] = [['email', /^(e[ _-]?mail|e-?mail[ _-]?address|address|mail)$/i], ['first_name', /^(first[ _-]?name|given[ _-]?name|fname|name)$/i], ['last_name', /^(last[ _-]?name|surname|family[ _-]?name|lname)$/i], ['company', /^(company|organi[sz]ation|business)$/i], ['tags', /^(tags?|labels?|groups?)$/i], ['consent', /^(opt[ _-]?in.*|consent.*|subscribed.*|sign(ed)?[ _-]?up.*|joined.*|created.*|date.*)$/i]];
/** What each column of a file probably holds. The person can change it. */
export function guess(rows: string[][]): Target[] { const used = new Set<Target>(), head = rows[0] ?? [], out = head.map((h, i): Target => { const t = GUESS.find(([k, re]) => !used.has(k) && re.test(h))?.[0] ?? (!used.has('email') && rows.slice(1, 6).some((r) => isEmail(tidy(r[i] ?? ''))) ? 'email' : null); if (t) used.add(t); return t ?? 'own'; }); return out; }
export const hasHead = (rows: string[][]) => !!rows[0] && !rows[0].some((c) => isEmail(tidy(c)));
export interface Incoming { email: string; first_name?: string; last_name?: string; company?: string; tags?: string[]; consent?: string; data?: Record<string, string> }
export interface Sorted { good: Incoming[]; bad: { line: number; value: string }[]; twice: number; typos: { from: string; to: string }[] }
/** Sorts a file: good rows, addresses that cannot exist, and people who are in it twice. Rows of the same person are put together. */
export function sortRows(rows: string[][], map: Target[], head: string[], fix = true): Sorted {
  const by = new Map<string, Incoming>(), bad: Sorted['bad'] = [], typos: Sorted['typos'] = []; let twice = 0; const at = map.indexOf('email'), start = head.length ? 2 : 1;
  rows.forEach((r, i) => { let email = tidy(r[at] ?? ''); if (!isEmail(email)) { bad.push({ line: i + start, value: (r[at] ?? '').slice(0, 80) }); return; } const to = meant(email); if (to) { typos.push({ from: email, to }); if (fix) email = to; }
    const p: Incoming = { email }; map.forEach((t, c) => { const v = (r[c] ?? '').trim().slice(0, 500); if (!v || t === 'skip' || t === 'email') return; if (t === 'tags') p.tags = [...new Set([...(p.tags ?? []), ...v.split(/[;,|]/).map((x) => x.trim().slice(0, 40)).filter(Boolean)])].slice(0, 20); else if (t === 'consent') { const d = Date.parse(v); if (!Number.isNaN(d) && d < Date.now() && d > 0) p.consent = new Date(d).toISOString(); } else if (t === 'own') { const k = fieldName(head[c] || `field_${c + 1}`); if (k) (p.data ??= {})[k] = v; } else p[t] = v.slice(0, 120); });
    const had = by.get(email); if (had) { twice++; by.set(email, { ...had, ...p, tags: [...new Set([...(had.tags ?? []), ...(p.tags ?? [])])], data: { ...had.data, ...p.data } }); } else by.set(email, p); });
  return { good: [...by.values()], bad, twice, typos };
}
/* Segments */
export const FIELDS = { tag: 'Tag', source: 'Came through', added: 'Joined', opened: 'Opened an email', clicked: 'Clicked a link', email: 'Address', company: 'Company' } as const;
export const OPS: Record<keyof typeof FIELDS, [string, string][]> = { tag: [['is', 'has'], ['not', 'does not have']], source: [['is', 'is'], ['not', 'is not']], added: [['within', 'in the last days'], ['before', 'more than days ago']], opened: [['within', 'in the last days'], ['not', 'not in the last days']], clicked: [['within', 'in the last days'], ['not', 'not in the last days']], email: [['has', 'contains'], ['not', 'does not contain']], company: [['has', 'contains'], ['not', 'does not contain']] };
export const isDays = (f: keyof typeof FIELDS) => ['added', 'opened', 'clicked'].includes(f);
export const ruleSchema = z.object({ field: z.enum(['tag', 'source', 'added', 'opened', 'clicked', 'email', 'company']), op: z.string().max(10), value: z.string().trim().min(1).max(80) }).refine((r) => OPS[r.field].some(([o]) => o === r.op) && (!isDays(r.field) || /^\d{1,4}$/.test(r.value)), 'This rule is not complete');
export const rulesSchema = z.object({ match: z.enum(['all', 'any']), rules: z.array(ruleSchema).min(1).max(8) });
export type Rules = z.infer<typeof rulesSchema>;
export const sayRule = (r: Rules['rules'][number]) => (isDays(r.field) ? `${FIELDS[r.field]} ${({ within: `in the last ${r.value} days`, before: `more than ${r.value} days ago`, not: `not in the last ${r.value} days` } as Record<string, string>)[r.op]}` : `${FIELDS[r.field]} ${OPS[r.field].find(([o]) => o === r.op)?.[1]} ${r.field === 'source' ? (SOURCES[r.value as keyof typeof SOURCES] ?? r.value).toLowerCase() : `“${r.value}”`}`);
export interface Segment { id: string; name: string; rules: Rules; people: number }
/* Forms */
export const formSchema = z.object({ title: z.string().trim().min(1).max(120), text: z.string().trim().max(400).default(''), button: z.string().trim().min(1).max(40), done: z.string().trim().min(1).max(200), consent: z.string().trim().min(10).max(300), names: z.boolean().default(false), tag: z.string().trim().max(40).default(''), confirm: z.boolean().default(true) });
export type FormData_ = z.infer<typeof formSchema>;
export interface SignupForm { id: string; token: string; name: string; live: boolean; data: FormData_; people: number }
/* Sending */
export interface DnsRecord { what: 'Proof' | 'SPF' | 'DKIM' | 'DMARC'; type: string; name: string; value: string; priority?: number; state: 'ok' | 'missing' | 'different' | 'waiting' }
export interface SendDomain { id: string; name: string; records: DnsRecord[]; ok: boolean; message: string; checkedAt: string | null }
/** The most emails in 24 hours at each step. A step up needs a day with good results. */
export const LEVELS = [200, 500, 1000, 2500, 5000, 10_000, 25_000, 50_000, 100_000] as const;
/** Google asks senders to stay under 0.1% and never to reach 0.3%. We warn at the first and stop before the second. */
export const RATE = { warn: .001, stop: .0025, bounceWarn: .02, bounceStop: .05 } as const;
export interface Health { sent: number; complaints: number; bounces: number; complaintRate: number; bounceRate: number; state: 'good' | 'warn' | 'stopped'; reason: string; limit: number; today: number; month: number; monthLimit: number }
/** The rates count at least 1,000 emails for complaints and 100 for bounces, so one person cannot stop a small list. */
export function judge(sent: number, complaints: number, bounces: number) { const c = complaints / Math.max(sent, 1000), b = bounces / Math.max(sent, 100); return { complaintRate: c, bounceRate: b, state: (c >= RATE.stop || b >= RATE.bounceStop ? 'stopped' : c >= RATE.warn || b >= RATE.bounceWarn ? 'warn' : 'good') as Health['state'] }; }
/* What a report says in words. Only from the person's own numbers, and only when there are enough of them. */
export interface Totals { sent: number; delivered: number; opens: number; clicks: number; unsubscribes: number; bounces: number; complaints: number }
export interface Advice { tone: 'good' | 'bad' | 'plain'; text: string; next?: string }
const share = (a: number, b: number) => (b ? a / b : 0), pc = (x: number) => `${(x * 100).toFixed(x < .01 ? 2 : 1)}%`;
export function advise(t: Totals, usual: Totals | null): Advice[] {
  const out: Advice[] = [], base = t.delivered || t.sent, open = share(t.opens, base), click = share(t.clicks, base), left = share(t.unsubscribes, base); if (base < 50) return [{ tone: 'plain', text: `${base} ${base === 1 ? 'person has' : 'people have'} this email so far. That is too few to say what worked.`, next: 'Look again after a larger campaign.' }];
  if (usual && usual.delivered >= 200) { const uo = share(usual.opens, usual.delivered), uc = share(usual.clicks, usual.delivered);
    if (open > uo * 1.15) out.push({ tone: 'good', text: `${pc(open)} opened it. Your other campaigns reach ${pc(uo)}.`, next: 'The subject line worked. Write the next one in the same way.' }); else if (open < uo * .85) out.push({ tone: 'bad', text: `${pc(open)} opened it. Your other campaigns reach ${pc(uo)}.`, next: 'Try a shorter subject that names one concrete thing.' });
    if (click > uc * 1.2) out.push({ tone: 'good', text: `${pc(click)} clicked. Your other campaigns reach ${pc(uc)}.`, next: 'Keep this layout and the same kind of button.' }); else if (click < uc * .8) out.push({ tone: 'bad', text: `${pc(click)} clicked. Your other campaigns reach ${pc(uc)}.`, next: 'Move the main button higher and keep one action for each email.' }); if (!out.length) out.push({ tone: 'plain', text: `Opens (${pc(open)}) and clicks (${pc(click)}) are close to your other campaigns.`, next: 'Change one thing next time, the subject or the main button, so you see what moves the numbers.' });
  } else out.push({ tone: 'plain', text: `${pc(open)} opened it and ${pc(click)} clicked.`, next: 'After your next campaigns this page compares each one with your own average.' });
  if (left > .005) out.push({ tone: 'bad', text: `${pc(left)} unsubscribed.`, next: 'Write to a smaller segment, or less often.' }); if (share(t.bounces, t.sent) >= RATE.bounceWarn) out.push({ tone: 'bad', text: `${pc(share(t.bounces, t.sent))} of the addresses do not work.`, next: 'They are off your list now. Check where they came from.' }); if (share(t.complaints, Math.max(t.sent, 1000)) >= RATE.warn) out.push({ tone: 'bad', text: `${t.complaints} ${t.complaints === 1 ? 'person' : 'people'} marked it as spam.`, next: 'Write only to people who asked for it. At 0.25% sending stops by itself.' }); return out;
}
