import { after } from 'next/server';
import { appUrl, route } from '@/lib/server/http';
import { clicked, opened, poke } from '@/lib/server/sending';
const DOT = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
/** `o` is the picture that counts an open. A number is a link of that campaign, and only links that were in the approved email are ever opened. */
export const GET = route(async (req, x) => {
  const { token, n } = await x.params; if (n === 'o') { const agent = req.headers.get('user-agent') ?? ''; after(() => opened(token, agent).catch(() => { /* A lost open is no reason for a broken picture. */ })); poke(appUrl(req)); return new Response(DOT, { headers: { 'Content-Type': 'image/gif', 'Cache-Control': 'no-store, private' } }); }
  const to = /^\d{1,4}$/.test(n) ? await clicked(token, Number(n)) : null; return new Response(null, { status: 302, headers: { Location: to ?? '/', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' } });
});
