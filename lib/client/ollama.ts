'use client';
import { createStore } from './store';
import type { AiEvent } from '@/lib/server/ai/agent';
import { localTask } from '@/lib/email/local-ai';
import type { EmailDoc } from '@/lib/email/schema';
/** Ollama runs on the person's computer. This page talks to it directly, so it needs no key, and the text goes to no server, not even ours. */
export const OLLAMA = 'ollama', HOME = 'http://localhost:11434';
export interface LocalModel { name: string; size: number; params: string; quant: string; thinks: boolean; loaded: boolean; /** Part of it that runs on the graphics card, 0 to 1. */ gpu: number | null }
export const local = createStore({ on: false, url: HOME }, { key: 'gr8r.email.ollama', keys: ['on', 'url'] });
export const ollama = createStore({ state: 'idle' as 'idle' | 'checking' | 'ok' | 'off' | 'blocked', version: '', models: [] as LocalModel[], cloud: 0, error: '' });
/** Only this computer or the private network around it. */
export function localUrl(v: string): string | null { try { const u = new URL(/^https?:\/\//.test(v.trim()) ? v.trim() : `http://${v.trim()}`), h = u.hostname.replace(/^\[|\]$/g, ''); if (u.username || u.password) return null; return /^(localhost|127(\.\d+){3}|::1|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2}|[\w-]+\.local)$/i.test(h) ? u.origin : null; } catch { return null; } }
const get = async (base: string, path: string, body?: object) => { const r = await fetch(`${base}${path}`, { ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(`Ollama answered with ${r.status}.`); return r.json(); };
/** Looks for Ollama, tells "not running" from "running, but this site is not allowed", and reads its models. Nothing is downloaded. */
export async function detect(url = local.get().url): Promise<boolean> {
  const base = localUrl(url); if (!base) { ollama.set({ state: 'off', error: 'Use an address on this computer or your own network, such as http://localhost:11434.', models: [] }); return false; } ollama.set({ state: 'checking', error: '' });
  try {
    const v = await get(base, '/api/version') as { version: string }, tags = (await get(base, '/api/tags') as { models?: { name: string; size: number; remote_host?: string; remote_model?: string; details?: { parameter_size?: string; quantization_level?: string } }[] }).models ?? [], ps = (await get(base, '/api/ps').catch(() => ({ models: [] })) as { models?: { name: string; size: number; size_vram?: number }[] }).models ?? [];
    const cloud = tags.filter((t) => t.remote_host || t.remote_model || /[:-]cloud$/.test(t.name)), mine = tags.filter((t) => !cloud.includes(t)).slice(0, 40), caps = await Promise.all(mine.map((t) => get(base, '/api/show', { model: t.name }).then((r: { capabilities?: string[] }) => r.capabilities ?? null, () => null)));
    const models = mine.flatMap((t, i): LocalModel[] => { const c = caps[i], run = ps.find((p) => p.name === t.name); return c && !c.includes('completion') ? [] : [{ name: t.name, size: t.size, params: t.details?.parameter_size ?? '', quant: t.details?.quantization_level ?? '', thinks: !!c?.includes('thinking'), loaded: !!run, gpu: run ? (run.size ? (run.size_vram ?? 0) / run.size : 0) : null }]; }).sort((a, b) => a.size - b.size);
    ollama.set({ state: 'ok', version: v.version, models, cloud: cloud.length, error: '' }); return true;
  } catch (e) {
    /* A request that needs no permission still goes through when only the permission is missing. */
    const there = await fetch(`${base}/api/version`, { mode: 'no-cors', signal: AbortSignal.timeout(4000) }).then(() => true, () => false); ollama.set({ state: there ? 'blocked' : 'off', error: there ? '' : (e as Error).name === 'TimeoutError' ? 'Ollama did not answer in time.' : '', models: [], cloud: 0 }); return false;
  }
}
/** Room a model needs while it runs: its file, plus the text it works on. */
export const needs = (m: LocalModel) => m.size * 1.2 + 1e9;
/** Browsers round this number and stop at a ceiling, so it is a hint and never a reason to block. */
export const memory = () => (typeof navigator === 'undefined' ? null : (navigator as { deviceMemory?: number }).deviceMemory ?? null);
export function warning(m: LocalModel): string { const gb = needs(m) / 1e9, have = memory(); if (m.gpu !== null && m.gpu < .5) return 'It runs mostly on the processor, so answers will be slow.'; if (have && have < 8 && gb > have) return `Needs about ${gb.toFixed(0)} GB of free memory. This computer reports ${have} GB.`; return gb > 12 ? `Needs about ${gb.toFixed(0)} GB of free memory or graphics memory. Close other programs first.` : ''; }
interface Job { doc: EmailDoc; prompt: string; model: string; sel: string[]; brand: { name?: string; address?: string } | null }
export async function runLocal(j: Job, signal: AbortSignal, on: (e: AiEvent) => void): Promise<void> {
  const base = localUrl(local.get().url)!, t = localTask(j.doc, j.sel, j.prompt, j.brand), m = ollama.get().models.find((x) => x.name === j.model), step = { type: 'tool' as const, id: 'local', name: 'local' }; on({ ...step, label: m?.loaded ? `${j.model} is writing on your computer` : `Loading ${j.model}, then writing. The first time can take a minute`, state: 'run' });
  let r: Response; try { r = await fetch(`${base}/api/chat`, { method: 'POST', signal, body: JSON.stringify({ model: j.model, stream: true, format: t.schema, ...(m?.thinks ? { think: false } : {}), options: { num_ctx: 8192, temperature: .6 }, messages: [{ role: 'system', content: t.system }, { role: 'user', content: t.prompt }] }) }); } catch (e) { if (signal.aborted) throw e; throw new Error('Ollama cannot be reached any more. Check that it is still running.'); }
  if (!r.ok) { const x = await r.json().catch(() => ({})) as { error?: string }; throw new Error(`Ollama answered with an error. ${x.error ?? r.status}`); }
  const rd = r.body!.getReader(), dec = new TextDecoder(); let b = '', out = '', why = '', tokens = 0;
  for (;;) { const { done, value } = await rd.read(); b += done ? '\n' : dec.decode(value, { stream: true }); let i; while ((i = b.indexOf('\n')) >= 0) { const l = b.slice(0, i).trim(); b = b.slice(i + 1); if (!l) continue; const e = JSON.parse(l) as { message?: { content?: string }; done?: boolean; done_reason?: string; error?: string; eval_count?: number; prompt_eval_count?: number }; if (e.error) throw new Error(`Ollama stopped with an error. ${e.error}`); out += e.message?.content ?? ''; if (e.done) { why = e.done_reason ?? 'stop'; tokens = (e.eval_count ?? 0) + (e.prompt_eval_count ?? 0); } } if (done) break; }
  if (!why) throw new Error('The connection to Ollama ended early. Nothing was changed.'); if (why === 'length') throw new Error('The answer was too long for this model. Select one section and ask again.');
  let a: unknown; try { a = JSON.parse(out); } catch { throw new Error('The model did not answer in a usable form. Try again, or pick a larger model.'); }
  const f = t.finish(a); on({ ...step, label: 'Written on your computer', state: 'ok' }); on({ type: 'text', delta: f.text }); on({ type: 'done', doc: f.doc, text: f.text, notes: f.notes, tokens, requests: 1 });
}
