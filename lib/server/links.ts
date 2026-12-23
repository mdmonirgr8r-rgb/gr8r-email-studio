import { safeGet } from './net';
import { HttpError } from './http';
export interface LinkState { url: string; ok: boolean; note: string }
/** Opens each address once, the way a reader would. Some sites refuse robots, so a refusal is reported as unknown and never as broken. */
export async function checkLinks(urls: string[]): Promise<LinkState[]> {
  return Promise.all(urls.map(async (url): Promise<LinkState> => {
    try { const { res } = await safeGet(url, { 'User-Agent': 'Mozilla/5.0 (compatible; Gr8rLinkCheck/1.0)', Accept: '*/*' }, AbortSignal.timeout(12e3)); await res.body?.cancel(); if (res.ok) return { url, ok: true, note: '' }; if ([404, 410].includes(res.status)) return { url, ok: false, note: 'This page does not exist.' }; if (res.status >= 500) return { url, ok: false, note: `The site answers with an error (${res.status}).` }; return { url, ok: true, note: `The site does not let us check it (${res.status}). Open it yourself.` }; }
    catch (e) { return { url, ok: false, note: e instanceof HttpError ? e.message : (e as Error).name === 'TimeoutError' ? 'The site did not answer in 12 seconds.' : 'The site cannot be reached.' }; }
  }));
}
