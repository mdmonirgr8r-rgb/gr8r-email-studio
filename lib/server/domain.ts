import { Resolver } from 'node:dns/promises';
/** What mail services look for in the DNS of a sending domain. Gmail and Yahoo ask for all three from anyone who sends in bulk. */
export interface DomainHealth { domain: string; spf: boolean | null; dkim: boolean | null; dmarc: boolean | null; policy: string }
/** Selectors that the sending platforms use. A key under another name cannot be found from outside, so a miss is "not found" and not "missing". */
const SELECTORS = ['mail', 'brevo1', 'brevo2', 'resend', 'k1', 'k2', 'k3', 's1', 's2', 'google', 'selector1', 'selector2', 'hs1', 'hs2', 'kl', 'kl2', 'mg', 'mta', 'pic', 'smtp', 'cio', 'default'];
type Txt = (name: string) => Promise<string[][]>;
export async function domainHealth(domain: string, txt: Txt = (() => { const r = new Resolver({ timeout: 4000, tries: 2 }); return (n: string) => r.resolveTxt(n); })()): Promise<DomainHealth> {
  /* Null means that the DNS did not answer, which is not the same as "no record". */
  const read = async (n: string): Promise<string[] | null> => { try { return (await txt(n)).map((x) => x.join('')); } catch (e) { return ['ENOTFOUND', 'ENODATA'].includes((e as { code?: string }).code ?? '') ? [] : null; } }, org = domain.split('.').slice(-2).join('.');
  const [root, d0, keys] = await Promise.all([read(domain), read(`_dmarc.${domain}`), Promise.all(SELECTORS.map((s) => read(`${s}._domainkey.${domain}`)))]), d = d0 && !d0.some((t) => /^v=DMARC1/i.test(t)) && org !== domain ? await read(`_dmarc.${org}`) : d0, rule = d?.find((t) => /^v=DMARC1/i.test(t)) ?? '';
  const dkim = keys.some((l) => l?.some((t) => /(^|;)\s*p=[A-Za-z0-9+/]{20,}/.test(t))); return { domain, spf: root ? root.some((t) => /^v=spf1/i.test(t)) : null, dkim: dkim ? true : keys.every((l) => l === null) ? null : false, dmarc: d ? !!rule : null, policy: /\bp=(\w+)/.exec(rule)?.[1] ?? '' };
}
