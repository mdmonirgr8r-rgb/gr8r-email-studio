import Anthropic from '@anthropic-ai/sdk';
import { HttpError } from '../http';
import { isFreeGemini } from '@/lib/email/connect';
import { safeFetch } from '../net';
export type AiProvider = 'openai' | 'anthropic' | 'gemini' | 'compatible';
export interface Call { id: string; name: string; args: Record<string, unknown>; bad?: string }
export interface Result { id: string; name: string; text: string; error?: boolean }
export interface Turn { text: string; calls: Call[]; stop: 'end' | 'tools' | 'length' | 'refused'; tokens: number }
export interface ToolDef { name: string; description: string; schema: Record<string, unknown> }
export interface Img { mime: string; data: string }
export interface Msg { role: 'user' | 'assistant'; text: string }
export interface Start { model: string; system: string; history: Msg[]; prompt: string; images: Img[]; tools: ToolDef[]; onText: (t: string) => void; /** Called when a free limit makes us wait. */ onWait?: (seconds: number) => void; signal: AbortSignal }
/** A conversation with one provider. Each keeps its own history in the provider's own format, because all of them want their reasoning handed back untouched. */
export interface Session { step(results?: Result[]): Promise<Turn> }
export interface Creds { provider: AiProvider; key: string; baseUrl?: string; /** Gemini only. Anything but an explicit false keeps paid models out. */ freeOnly?: boolean }
/** Tests point these at a local stand-in. */
const BASE = { openai: () => process.env.AI_BASE_OPENAI ?? 'https://api.openai.com/v1', anthropic: () => process.env.AI_BASE_ANTHROPIC, gemini: () => process.env.AI_BASE_GEMINI ?? 'https://generativelanguage.googleapis.com/v1beta' };
const MAX = 32_000, NAMES = { openai: 'OpenAI', anthropic: 'Anthropic', gemini: 'Gemini', compatible: 'The endpoint' };
const args = (s: string): Pick<Call, 'args' | 'bad'> => { try { const v = JSON.parse(s || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? { args: v } : { args: {}, bad: 'The arguments were not an object.' }; } catch { return { args: {}, bad: 'The arguments were not valid JSON.' }; } };
async function fail(p: AiProvider, r: Response): Promise<never> {
  const t = await r.text().catch(() => ''); let m = ''; if (p === 'gemini') geminiProblem(r.status, t); try { const j = JSON.parse(t); m = (Array.isArray(j) ? j[0] : j)?.error?.message ?? ''; } catch { /* not JSON */ } const who = NAMES[p];
  if (r.status === 401 || r.status === 403) throw new HttpError(409, `${who} refused the key. Check it under Integrations.${m ? ` It said: ${m}` : ''}`, 'provider_auth'); if (r.status === 429) throw new HttpError(429, `${who} says the limit or the credit of your key is used up.${m ? ` ${m}` : ''}`, 'provider_limit'); if (r.status === 404) throw new HttpError(409, `${who} does not know that model. Pick another one.`, 'provider_model');
  throw new HttpError(502, `${who} answered with an error (${r.status}).${m ? ` ${m}` : ''}`, 'provider');
}
async function* sse(r: Response): AsyncGenerator<Record<string, never>> { const rd = r.body!.getReader(), dec = new TextDecoder(); let b = ''; for (;;) { const { done, value } = await rd.read(); b += done ? '\n\n' : dec.decode(value, { stream: true }); let i; while ((i = b.search(/\r?\n\r?\n/)) >= 0) { const ev = b.slice(0, i); b = b.slice(i).replace(/^\r?\n\r?\n/, ''); const d = ev.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trimStart()).join('\n'); if (d && d !== '[DONE]') try { yield JSON.parse(d); } catch { /* keep-alive or partial line */ } } if (done) return; } }
type J = any; // eslint-disable-line @typescript-eslint/no-explicit-any
function openai(c: Creds, s: Start): Session {
  const input: J[] = [...s.history.map((m) => ({ role: m.role, content: m.text })), { role: 'user', content: [{ type: 'input_text', text: s.prompt }, ...s.images.map((i) => ({ type: 'input_image', image_url: `data:${i.mime};base64,${i.data}` }))] }], tools = s.tools.map((t) => ({ type: 'function', name: t.name, description: t.description, parameters: t.schema, strict: false }));
  return { async step(res) {
    if (res) input.push(...res.map((r) => ({ type: 'function_call_output', call_id: r.id, output: r.error ? `Error: ${r.text}` : r.text })));
    const r = await fetch(`${BASE.openai()}/responses`, { method: 'POST', signal: s.signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${c.key}` }, body: JSON.stringify({ model: s.model, instructions: s.system, input, ...(tools.length ? { tools } : {}), store: false, stream: true, max_output_tokens: MAX }) }); if (!r.ok) await fail('openai', r);
    const t: Turn = { text: '', calls: [], stop: 'end', tokens: 0 }; let over = false;
    for await (const e of sse(r) as AsyncGenerator<J>) {
      if (e.type === 'response.output_text.delta') { t.text += e.delta; s.onText(e.delta); } else if (e.type === 'response.refusal.delta') t.stop = 'refused';
      else if (e.type === 'response.output_item.done') { input.push(e.item); if (e.item.type === 'function_call') t.calls.push({ id: e.item.call_id, name: e.item.name, ...args(e.item.arguments) }); }
      else if (e.type === 'response.completed' || e.type === 'response.incomplete') { over = true; t.tokens = e.response?.usage?.total_tokens ?? 0; if (e.type === 'response.incomplete') t.stop = e.response?.incomplete_details?.reason === 'content_filter' ? 'refused' : 'length'; }
      else if (e.type === 'response.failed' || e.type === 'error') throw new HttpError(502, `OpenAI stopped with an error. ${e.response?.error?.message ?? e.message ?? e.error?.message ?? ''}`.trim(), 'provider');
    } if (!over) throw new HttpError(502, 'The connection to OpenAI ended early. Try again.', 'provider'); if (t.stop === 'end' && t.calls.length) t.stop = 'tools'; return t;
  } };
}
function anthropic(c: Creds, s: Start): Session {
  const client = new Anthropic({ apiKey: c.key, baseURL: BASE.anthropic(), maxRetries: 1 }), fallback = /^claude-(fable-5-[12]|opus-5(-[56])?|sonnet-5-[56])$/.test(s.model);
  const messages: Anthropic.Beta.BetaMessageParam[] = [...s.history.map((m) => ({ role: m.role, content: m.text })), { role: 'user', content: [...s.images.map((i) => ({ type: 'image' as const, source: { type: 'base64' as const, media_type: i.mime as 'image/png', data: i.data } })), { type: 'text', text: s.prompt }] }], tools = s.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.schema as unknown as Anthropic.Beta.BetaTool.InputSchema }));
  return { async step(res) {
    if (res) messages.push({ role: 'user', content: res.map((r) => ({ type: 'tool_result' as const, tool_use_id: r.id, content: r.text, is_error: r.error })) });
    try {
      const st = client.beta.messages.stream({ model: s.model, max_tokens: MAX, system: [{ type: 'text', text: s.system, cache_control: { type: 'ephemeral' } }], messages, ...(tools.length ? { tools } : {}), ...(fallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}) }, { signal: s.signal }); st.on('text', (d) => s.onText(d));
      const m = await st.finalMessage(); messages.push({ role: 'assistant', content: m.content as Anthropic.Beta.BetaContentBlockParam[] }); const why = m.stop_reason as string;
      const calls = m.content.flatMap((b) => (b.type === 'tool_use' ? [{ id: b.id, name: b.name, ...(b.input && typeof b.input === 'object' ? { args: b.input as Record<string, unknown> } : { args: {}, bad: 'The arguments were not an object.' }) }] : []));
      return { text: m.content.map((b) => (b.type === 'text' ? b.text : '')).join(''), calls: why === 'tool_use' ? calls : [], stop: why === 'tool_use' ? 'tools' : why === 'refusal' ? 'refused' : why === 'max_tokens' || why === 'model_context_window_exceeded' ? 'length' : 'end', tokens: m.usage.input_tokens + m.usage.output_tokens };
    } catch (e) { if (e instanceof Anthropic.APIUserAbortError) throw e; if (e instanceof Anthropic.APIError && e.status) await fail('anthropic', new Response(JSON.stringify(e.error ?? { error: { message: e.message } }), { status: e.status })); if (e instanceof Anthropic.APIError) throw new HttpError(502, `Anthropic could not be reached. ${e.message}`, 'provider'); throw e; }
  } };
}
/** Google says which limit was hit and how long to wait. */
const quota = (t: string) => { try { const v = JSON.parse(t), d: J[] = (Array.isArray(v) ? v[0] : v)?.error?.details ?? [], ids = d.flatMap((x) => (x.violations ?? []).map((y: J) => String(y.quotaId ?? ''))), w = d.map((x) => /^(\d+(?:\.\d+)?)s$/.exec(x.retryDelay ?? '')?.[1]).find(Boolean); return { day: ids.some((i) => /PerDay/i.test(i)), free: ids.some((i) => /FreeTier/i.test(i)), wait: w ? Math.ceil(+w) : null }; } catch { return { day: false, free: false, wait: null }; } };
function geminiProblem(status: number, t: string) {
  if (status === 400 && /API[ _]key/i.test(t)) throw new HttpError(409, 'Gemini refused the key. Copy it again from Google AI Studio.', 'provider_auth');
  if (status !== 429) return; const k = quota(t); throw new HttpError(429, k.day ? 'Today\'s Gemini requests for this model are used up. Google resets them at midnight Pacific time. You can pick another free model, and the Flash-Lite ones usually allow more. Nothing was changed or billed by us.' : `Gemini allows only a few requests a minute${k.free ? ' on the free tier' : ''}. Try again in ${k.wait ? `${k.wait} seconds` : 'a minute'}.`, 'provider_limit');
}
const pause = (ms: number, signal: AbortSignal) => new Promise<void>((ok, no) => { const t = setTimeout(ok, ms); signal.addEventListener('abort', () => { clearTimeout(t); no(signal.reason ?? new Error('aborted')); }, { once: true }); });
/** Gemini takes a subset of JSON Schema. */
const lean = (v: J): J => (Array.isArray(v) ? v.map(lean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !['pattern', 'additionalProperties', 'propertyNames', 'format', '$schema', 'default'].includes(k)).map(([k, x]) => [k, lean(x)])) : v);
function gemini(c: Creds, s: Start): Session {
  const contents: J[] = [...s.history.map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] })), { role: 'user', parts: [...s.images.map((i) => ({ inlineData: { mimeType: i.mime, data: i.data } })), { text: s.prompt }] }];
  return { async step(res) {
    if (res) contents.push({ role: 'user', parts: res.map((r) => ({ functionResponse: { ...(r.id.startsWith('local-') ? {} : { id: r.id }), name: r.name, response: r.error ? { error: r.text } : { result: r.text } } })) });
    const post = () => fetch(`${BASE.gemini()}/models/${encodeURIComponent(s.model)}:streamGenerateContent?alt=sse`, { method: 'POST', signal: s.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key }, body: JSON.stringify({ systemInstruction: { parts: [{ text: s.system }] }, contents, ...(s.tools.length ? { tools: [{ functionDeclarations: s.tools.map((t) => ({ name: t.name, description: t.description, parametersJsonSchema: lean(t.schema) })) }] } : {}), generationConfig: { maxOutputTokens: MAX } }) });
    /* A minute limit passes by itself, so it is waited out twice at most. A used up day, or any other error, is shown as it is. The model never changes on its own. */
    let r = await post(); for (let i = 0; i < 2 && !r.ok; i++) { const t = await r.clone().text(), k = quota(t), sec = r.status === 429 && !k.day && k.wait && k.wait <= 65 ? k.wait : r.status === 503 && !i ? 4 : 0; if (!sec) break; s.onWait?.(sec); await pause(sec * 1000, s.signal); r = await post(); } if (!r.ok) await fail('gemini', r);
    const t: Turn = { text: '', calls: [], stop: 'end', tokens: 0 }, parts: J[] = []; let why = '';
    for await (const e of sse(r) as AsyncGenerator<J>) { if (e.error) throw new HttpError(502, `Gemini stopped with an error. ${e.error.message ?? ''}`, 'provider'); if (e.promptFeedback?.blockReason) t.stop = 'refused'; const k = e.candidates?.[0]; why = k?.finishReason ?? why; t.tokens = e.usageMetadata?.totalTokenCount ?? t.tokens; for (const p of k?.content?.parts ?? []) { parts.push(p); if (p.functionCall) t.calls.push({ id: p.functionCall.id ?? `local-${parts.length}`, name: p.functionCall.name, args: p.functionCall.args ?? {} }); else if (p.text && !p.thought) { t.text += p.text; s.onText(p.text); } } }
    if (parts.length) contents.push({ role: 'model', parts }); if (why === 'MAX_TOKENS') { t.stop = 'length'; t.calls = []; } else if (/SAFETY|PROHIBITED|BLOCKLIST|RECITATION|SPII/.test(why)) { t.stop = 'refused'; t.calls = []; } else if (t.stop === 'end' && t.calls.length) t.stop = 'tools'; return t;
  } };
}
/** Any server that speaks the common chat completions format. The address comes from the user, so requests go through the guarded fetch. */
function compatible(c: Creds, s: Start): Session {
  const messages: J[] = [{ role: 'system', content: s.system }, ...s.history.map((m) => ({ role: m.role, content: m.text })), { role: 'user', content: s.images.length ? [{ type: 'text', text: s.prompt }, ...s.images.map((i) => ({ type: 'image_url', image_url: { url: `data:${i.mime};base64,${i.data}` } }))] : s.prompt }], tools = s.tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.schema } }));
  return { async step(res) {
    if (res) messages.push(...res.map((r) => ({ role: 'tool', tool_call_id: r.id, content: r.error ? `Error: ${r.text}` : r.text })));
    const r = await safeFetch(`${c.baseUrl!.replace(/\/$/, '')}/chat/completions`, { method: 'POST', signal: s.signal, headers: { 'Content-Type': 'application/json', ...(c.key ? { Authorization: `Bearer ${c.key}` } : {}) }, body: JSON.stringify({ model: s.model, messages, ...(tools.length ? { tools } : {}), stream: true }) }); if (!r.ok) await fail('compatible', r);
    const t: Turn = { text: '', calls: [], stop: 'end', tokens: 0 }, raw: { id: string; name: string; a: string }[] = []; let why = '';
    for await (const e of sse(r) as AsyncGenerator<J>) { if (e.error) throw new HttpError(502, `The endpoint stopped with an error. ${e.error.message ?? ''}`, 'provider'); const k = e.choices?.[0]; if (e.usage) t.tokens = e.usage.total_tokens ?? 0; if (!k) continue; why = k.finish_reason ?? why; if (k.delta?.content) { t.text += k.delta.content; s.onText(k.delta.content); } for (const x of k.delta?.tool_calls ?? []) { const q = (raw[x.index ?? 0] ??= { id: '', name: '', a: '' }); if (x.id) q.id = x.id; if (x.function?.name) q.name += x.function.name; q.a += x.function?.arguments ?? ''; } }
    const list = raw.filter(Boolean).map((q, i) => ({ ...q, id: q.id || `call_${i}` })); messages.push({ role: 'assistant', content: t.text || null, ...(list.length ? { tool_calls: list.map((q) => ({ id: q.id, type: 'function', function: { name: q.name, arguments: q.a } })) } : {}) });
    if (why === 'length') t.stop = 'length'; else if (why === 'content_filter') t.stop = 'refused'; else if (list.length) { t.stop = 'tools'; t.calls = list.map((q) => ({ id: q.id, name: q.name, ...args(q.a) })); } return t;
  } };
}
/** Paid Gemini models are refused here, below every route and tool that uses them. */
const affordable = (c: Creds, model: string) => { if (c.provider === 'gemini' && c.freeOnly !== false && !isFreeGemini(model)) throw new HttpError(409, `${model} is not on Google's list of free models, so it was not used. Pick a free one, or allow paid models for this connection under Integrations.`, 'paid_model'); };
export const session = (c: Creds, s: Start): Session => { affordable(c, s.model); return ({ openai, anthropic, gemini, compatible })[c.provider](c, s); };
/** Models come from the provider, so the list is right on the day it is opened. It also proves the key works. */
export async function models(c: Creds): Promise<{ id: string; name: string; free?: boolean }[]> {
  if (c.provider === 'anthropic') { try { const out: { id: string; name: string }[] = []; for await (const m of new Anthropic({ apiKey: c.key, baseURL: BASE.anthropic(), maxRetries: 1, timeout: 20e3 }).models.list({ limit: 100 })) out.push({ id: m.id, name: m.display_name ?? m.id }); return out; } catch (e) { if (e instanceof Anthropic.APIError && e.status) await fail('anthropic', new Response(JSON.stringify(e.error ?? {}), { status: e.status })); throw new HttpError(502, 'Anthropic could not be reached. Try again.', 'provider'); } }
  const signal = AbortSignal.timeout(20e3); let r: Response; try { r = c.provider === 'openai' ? await fetch(`${BASE.openai()}/models`, { headers: { Authorization: `Bearer ${c.key}` }, signal }) : c.provider === 'gemini' ? await fetch(`${BASE.gemini()}/models?pageSize=200`, { headers: { 'x-goog-api-key': c.key }, signal }) : await safeFetch(`${c.baseUrl!.replace(/\/$/, '')}/models`, { headers: c.key ? { Authorization: `Bearer ${c.key}` } : {}, signal }); } catch (e) { if (e instanceof HttpError) throw e; throw new HttpError(502, `${NAMES[c.provider]} could not be reached. Check the address and try again.`, 'provider'); }
  if (!r.ok) await fail(c.provider, r); const j = (await r.json().catch(() => ({}))) as J;
  if (c.provider === 'gemini') return (j.models ?? []).filter((m: J) => m.supportedGenerationMethods?.includes('generateContent') && !/embedding|image|tts|audio|live|robotics|computer/i.test(m.name)).map((m: J) => ({ id: m.name.replace(/^models\//, ''), name: m.displayName ?? m.name })).filter((m: { id: string }) => c.freeOnly === false || isFreeGemini(m.id)).map((m: { id: string; name: string }) => (isFreeGemini(m.id) ? { ...m, free: true } : m));
  const all = ((j.data ?? j.models ?? []) as J[]).map((m) => ({ id: String(m.id ?? m.name), name: String(m.id ?? m.name), at: Number(m.created ?? 0) })); return (c.provider === 'openai' ? all.filter((m) => /^(gpt-[5-9]|gpt-4\.1|o\d)/.test(m.id) && !/audio|realtime|image|tts|transcribe|search|embedding|instruct|codex|deep-research/.test(m.id)).sort((a, b) => b.at - a.at) : all).map(({ id, name }) => ({ id, name }));
}
/** The best starting model that this key can actually use. */
const FIRST: Record<AiProvider, RegExp[]> = { openai: [/^gpt-6\.3-astra$/, /^gpt-6/, /^gpt-5/], anthropic: [/^claude-opus-5-6$/, /^claude-opus-5/, /^claude-(opus|sonnet)/], gemini: [/^gemini-helium$/, /^gemini-4-hydrogen/, /^gemini-3.*flash$/, /flash-lite/], compatible: [] };
export const firstModel = (p: AiProvider, l: { id: string }[]) => { for (const r of FIRST[p]) { const m = l.find((x) => r.test(x.id)); if (m) return m.id; } return l[0]?.id ?? ''; };
