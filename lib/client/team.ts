'use client';
import { useEffect } from 'react';
import { api, app, fail } from './app';
import { ed, live, pullTeam, type Here } from './email';
import { edits, type TeamRole } from '@/lib/teams';
import { find } from '@/lib/email/ops';
export interface Team { id: string; name: string; role: TeamRole; people: number }
/** Opens a team, or one's own workspace. The page starts again, so nothing of the other one stays on the screen. */
export async function openTeam(team: string | null, to = '/app') { try { await api('team/open', 'POST', { team }); location.assign(to); return true; } catch (e) { fail(e); return false; } }
/** Says every five seconds, and with every new section, where this person is. Stops while the page is hidden. */
export function useLive() {
  const team = app.use((s) => s.user?.team?.id), design = ed.use((s) => (s.design && !s.design.local && !s.design.fresh ? s.design.id : '')), at = ed.use((s) => (s.doc && s.sel[0] ? (find(s.doc, s.sel[0])?.section.id ?? '') : ''));
  useEffect(() => {
    if (!team || !design) { live.set({ people: [] }); return; } let on = true, busy = false;
    const beat = async () => { if (busy || document.visibilityState === 'hidden') return; busy = true; try { const r = await api<{ people: Here[]; rev: number }>('email/presence', 'POST', { design, node: edits(app.get().user!.team!.role) ? at : '' }); if (!on) return; if (JSON.stringify(r.people) !== JSON.stringify(live.get().people)) live.set({ people: r.people }); const s = ed.get(); if (r.rev > (s.design?.rev ?? r.rev) && s.status !== 'saving' && !s.error?.gone) await pullTeam(); } catch { /* the next one tries again */ } finally { busy = false; } };
    const first = setTimeout(beat, 150), t = setInterval(beat, 5000), seen = () => void beat(); document.addEventListener('visibilitychange', seen); return () => { on = false; clearTimeout(first); clearInterval(t); document.removeEventListener('visibilitychange', seen); };
  }, [team, design, at]);
  useEffect(() => { if (!team || !design) return; const bye = () => navigator.sendBeacon?.('/api/email/presence', new Blob([JSON.stringify({ design, leave: true })], { type: 'application/json' })); addEventListener('pagehide', bye); return () => { removeEventListener('pagehide', bye); void api('email/presence', 'POST', { design, leave: true }).catch(() => {}); live.set({ people: [] }); }; }, [team, design]);
}
