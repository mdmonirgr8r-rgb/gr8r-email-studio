'use client';
import { useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { app, useOffered } from '@/lib/client/app';
import { readFile } from '@/lib/client/read-file';
import { preview, TEMPLATE_META } from '@/lib/email/templates/meta';
import { Describe } from '../email/pages/ai-studio';
import { useStart } from '../email/pages/shared';
import { I, Modal } from '../ui';
/** The usual emails, each with the free template it starts from. */
/** Shown with the name that the template has everywhere else. */
const USUAL = [['weekly-digest', 'Stories and links, sent regularly'], ['company-announcement', 'News from the company, as a letter'], ['minimal-discount', 'One offer with a code and a date'], ['product-announcement', 'One product and one reason to look'], ['order-confirmation', 'What was bought, as a receipt'], ['minimal-welcome', 'The first hello after signing up']].map(([t, note]) => ({ t, note, name: TEMPLATE_META.find((x) => x.id === t)!.name }));
const tile = 'group flex h-full w-full flex-col overflow-hidden rounded-lg border border-line text-left transition-colors hover:border-line-strong hover:bg-raised disabled:opacity-60';
const Words = ({ name, note }: { name: string; note: string }) => <span className="block px-3 py-2.5"><span className="block text-sm font-medium">{name}</span><span className="mt-0.5 block text-xs leading-4 text-muted">{note}</span></span>;
const Stage = ({ children }: { children: ReactNode }) => <span aria-hidden className="relative flex h-[104px] w-full items-end justify-center gap-2 overflow-hidden border-b border-line bg-subtle">{children}</span>;
/** Every way to begin an email, in one place. It opens from the bar, the rail, the dashboard and the list of emails. */
export function NewEmail() { const open = app.use((s) => s.creating), close = () => app.set({ creating: false }); return <Modal open={open} onClose={close} title="New email" size="xl"><Choices close={close} /></Modal>; }
function Choices({ close }: { close: () => void }) {
  const offered = useOffered();
  const router = useRouter(), { busy, start } = useStart(), html = useRef<HTMLInputElement>(null), design = useRef<HTMLInputElement>(null), [bad, setBad] = useState(''), [ai, setAi] = useState(false);
  const make = async (o: Parameters<typeof start>[0], key: string) => { await start(o, key); close(); }, go = (h: string) => { close(); router.push(h); };
  const read = async (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setBad(''); try { await make(await readFile(f), 'file'); } catch (x) { setBad((x as Error).message); } };
  if (ai) return <div className="grid gap-4"><button type="button" className="btn btn-ghost btn-sm -ml-2 justify-self-start" onClick={() => setAi(false)}><I n="arrow-left" size={14} />All ways to start</button><Describe tight onStart={close} /></div>;
  return <div className="grid gap-5">
    <section aria-label="Start"><ul className="grid gap-3 sm:grid-cols-3">
      <li><button className={tile} disabled={!!busy} onClick={() => make({}, 'blank')}><Stage><span className="grid h-[84px] w-[92px] place-items-center rounded-t bg-white text-[#8f8f94] shadow-chip"><I n="plus" size={20} /></span></Stage><Words name={busy === 'blank' ? 'Opening' : 'Blank email'} note="An empty page, 600 px wide" /></button></li>
      <li><button className={tile} disabled={!!busy} onClick={() => go('/app/templates')}><Stage>{['studio-newsletter', 'magazine', 'member-offer'].map((t, i) => <span key={t} className="block w-[72px] overflow-hidden rounded-t shadow-chip" style={{ height: [72, 88, 72][i] }}><img src={preview(t)} alt="" className="block w-full" /></span>)}</Stage><Words name="Choose a template" note="50 original designs in the marketplace" /></button></li>
      <li><button className={tile} disabled={!!busy} onClick={() => setAi(true)}><Stage><span className="self-center"><I n="ai-sparkle" size={44} style="duotone" color="#fe370b" /></span></Stage><Words name="Generate with AI" note="Describe it, then finish it in the editor" /></button></li>
    </ul></section>
    <section aria-label="Common emails"><h3 className="mb-2 text-sm font-medium">Common emails</h3><ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{USUAL.filter((u) => offered({ id: u.t })).map(({ name, note, t }) => <li key={t}><button className={`${tile} !flex-row`} disabled={!!busy} onClick={() => make({ template: t }, t)}><span aria-hidden className="block h-[68px] w-[58px] shrink-0 self-stretch overflow-hidden border-r border-line bg-subtle max-sm:hidden"><img src={preview(t)} alt="" loading="lazy" className="block w-full" /></span><Words name={busy === t ? 'Opening' : name} note={note} /></button></li>)}</ul></section>
    <section aria-label="Import"><h3 className="mb-2 text-sm font-medium">Import</h3><ul className="grid gap-3 sm:grid-cols-2">{([['Import HTML', 'An .html file comes in as one block you can build around', 'file-code', html, '.html,.htm'], ['Import design file', 'A .json file exported from Gr8r Email Studio, with every block intact', 'upload', design, '.json']] as const).map(([name, note, icon, ref, accept]) => <li key={name}><input ref={ref} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-hidden onChange={read} /><button className={`${tile} !flex-row items-center`} disabled={!!busy} onClick={() => ref.current?.click()}><span aria-hidden className="ml-3 grid h-9 w-9 shrink-0 place-items-center rounded-md bg-subtle"><I n={icon} size={17} /></span><Words name={name} note={note} /></button></li>)}</ul>{bad && <p role="alert" className="mt-2 text-sm text-bad">{bad}</p>}</section>
  </div>;
}
