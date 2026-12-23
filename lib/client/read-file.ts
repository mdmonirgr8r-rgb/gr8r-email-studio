import { mk } from '@/lib/email/presets';
import { parseDoc, wrap } from '@/lib/email/ops';
import { sanitize } from '@/lib/email/sanitize';
import { blankDoc, type EmailDoc } from '@/lib/email/schema';
/** Opens our own design files with every block intact, and any other HTML as one sanitized block. */
export async function readFile(f: File): Promise<{ name: string; doc: EmailDoc }> {
  if (f.size > 1_500_000) throw new Error('That file is over 1.5 MB, which is too large for an email.'); const t = await f.text(), name = f.name.replace(/(\.email)?\.(json|html?)$/i, '') || 'Imported email';
  if (/\.json$/i.test(f.name)) { let j: { doc?: unknown; name?: string }; try { j = JSON.parse(t); } catch { throw new Error('That JSON file is damaged.'); } try { return { name: j.name ?? name, doc: parseDoc(j.doc ?? j) }; } catch { throw new Error('That is not a Gr8r Email Studio design file.'); } }
  const title = /<title[^>]*>([^<]*)<\/title>/i.exec(t)?.[1]?.trim() ?? '', inner = sanitize(/<body[^>]*>([\s\S]*?)<\/body>/i.exec(t)?.[1] ?? t, 'full'); if (!inner.trim()) throw new Error('There is nothing in that file that an email can use.'); const s = wrap([mk('html', { html: inner.slice(0, 190_000), pad: [0, 0, 0, 0] } as never)]); return { name, doc: parseDoc({ ...blankDoc(), subject: title, sections: [{ ...s, name: 'Imported HTML', pad: [0, 0, 0, 0] }] }) };
}
