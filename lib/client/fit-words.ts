'use client';
import { fontOf } from '@/lib/email/fonts';
import { colWidth, fontIdOf, padOf, secPad, typeOf } from '@/lib/email/look';
import { words } from '@/lib/email/sanitize';
import type { Block, EmailDoc } from '@/lib/email/schema';
import { needFont } from './fx';
/** Another font can be much wider. A large heading then breaks inside a word, so it gets smaller until its longest word fits, on both screens. */
export async function fitWords(d: EmailDoc): Promise<EmailDoc> {
  const name = fontOf(d.theme.heading).name; needFont(d.theme.heading); /* A font from the web first has to be known here. After two seconds the next best one is measured. */ if (d.theme.heading.startsWith('g:')) for (let i = 0; i < 20 && ![...document.fonts].some((x) => x.family.replace(/['"]/g, '') === name); i++) await new Promise((r) => setTimeout(r, 100));
  const g = document.createElement('canvas').getContext('2d')!, t = d.theme;
  const widest = async (b: Block): Promise<number> => { const y = typeOf(t, b), css = `${y.italic ? 'italic ' : ''}${y.weight} 100px ${fontOf(fontIdOf(t, (b as { font?: string }).font, 'heading')).stack}`, raw = words((b as { html: string }).html), s = y.tt === 'uppercase' ? raw.toUpperCase() : raw; await document.fonts.load(css, s).catch(() => []); g.font = css; return Math.max(1, ...s.split(/\s+/).map((w) => g.measureText(w).width + (w.length * y.ls * 100) / y.size)); };
  const sections = await Promise.all(d.sections.map(async (s) => ({ ...s, cols: await Promise.all(s.cols.map(async (c, ci) => { const side = (p: readonly number[]) => p[1] + p[3], own = c.pad ? side(c.pad) : 0, wide = colWidth(t, s, ci), stacked = s.cols.length === 1 || s.stack !== 'keep', sp = s.mpad ?? secPad(s), phone = (375 - (s.mpad ? side(sp) : Math.min(24, sp[1]) + Math.min(24, sp[3]))) * (stacked ? 1 : c.w / 100) - own; return { ...c, blocks: await Promise.all(c.blocks.map(async (b) => { if (b.type !== 'heading') return b; const y = typeOf(t, b), w = (await widest(b)) * 1.02, pad = side(padOf(b)), fit = (size: number, room: number) => (size * w > room * 100 ? Math.max(16, Math.floor((room * 100) / w)) : size), size = fit(y.size, wide - pad), small = fit(y.msize ?? y.size, phone - pad); return size === y.size && small === (y.msize ?? y.size) ? b : { ...b, size, ...(small < size ? { msize: small } : { msize: undefined }) }; })) }; })) })));
  return JSON.parse(JSON.stringify({ ...d, sections }));
}
