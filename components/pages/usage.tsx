'use client';
import { SignIn } from '@/components/sign-in';
import { useEffect } from 'react';
import Link from 'next/link';
import { app } from '@/lib/client/app';
import { loadUsage, usage } from '@/lib/client/agent';
import { JOBS } from '@/lib/email/agent';
import { Columns, Rows } from '../charts';
import { SettingsTabs } from '../layout/tabs';
import { Empty, Failed, I, PageHead } from '../ui';
const NAMES: Record<string, string> = { chat: 'Chat with the assistant', draft: 'New emails', ask: 'Changes in your words', ...Object.fromEntries(Object.entries(JOBS).filter(([k]) => k !== 'ask').map(([k, v]) => [k, v.name])) }, name = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
/** What is left, where it went, and how to get more. */
export function UsagePage() {
  const { user, ready } = app.use((s) => s), v = usage.use((s) => s.v), error = usage.use((s) => s.error); useEffect(() => { if (user) void loadUsage(true); }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ready) return <p className="text-sm text-muted">Loading</p>; if (!user) return <SignIn icon="ai-sparkle" title="Sign in to see your AI usage" next="/usage" />;
  const left = v ? v.limit - v.used : 0, all = v?.days.reduce((n, d) => n + d.n, 0) ?? 0, reset = v && new Date(v.resets).toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  return <><PageHead title="AI usage" note={user.team ? `Everybody in ${user.team.name} uses the same jobs.` : 'What the assistant did for you, and what is left this month.'} /><SettingsTabs />{error && !v ? <Failed text={error} onRetry={() => void loadUsage(true)} /> : !v ? <p role="status" className="text-sm text-muted">Loading</p> : <div className="grid gap-8">
    {v.on ? <section aria-label="This month" className="grid gap-4 rounded-lg border border-line p-5 sm:grid-cols-[1fr_auto] sm:items-center"><div className="min-w-0"><p className="text-2xl font-semibold tabular-nums">{left} <span className="text-base font-normal text-muted">of {v.limit} jobs left</span></p><div role="progressbar" aria-label="Jobs used" aria-valuemin={0} aria-valuemax={v.limit} aria-valuenow={v.used} className="mt-3 h-2 max-w-[460px] overflow-hidden rounded-full bg-subtle"><span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (v.used / Math.max(1, v.limit)) * 100)}%` }} /></div><p className="mt-2 text-sm text-muted">New jobs come on {reset}. A job that fails does not count.</p></div>{user.plan === 'free' && <Link className="btn btn-dark" href="/pricing">See Pro</Link>}</section>
      : <section aria-label="This month" className="rounded-lg border border-line p-5"><p className="text-sm font-medium">The built in assistant is off right now</p><p className="mt-1 text-sm text-muted">Everything with AI works with a key of your own. Google Gemini has a free tier.</p><Link className="btn btn-line btn-sm mt-3" href="/connections#ai"><I n="plug" size={14} />Connect a key</Link></section>}
    {all ? <><section className="rounded-lg border border-line p-5"><Columns title="Jobs a day, last 30 days" unit="jobs" bars={v.days.map((d, i) => ({ label: name(d.day), value: d.n, tick: i % 7 === 1 ? name(d.day) : undefined }))} /></section>
      <div className="grid gap-6 lg:grid-cols-2"><section className="min-w-0 rounded-lg border border-line p-5"><Rows title="By kind, this month" bars={v.kinds.map((k) => ({ label: NAMES[k.kind] ?? k.kind, value: k.n }))} /></section><section className="min-w-0 rounded-lg border border-line p-5"><h2 className="text-sm font-semibold">By email, this month</h2>{v.emails.length ? <ul className="mt-3 divide-y divide-line">{v.emails.map((e) => <li key={e.id} className="flex items-center gap-3 py-2 text-sm"><Link href={`/editor/${e.id}`} className="min-w-0 flex-1 truncate hover:underline">{e.name}</Link><span className="text-muted tabular-nums">{e.n}</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">Jobs for emails that are not saved yet are not listed here.</p>}</section></div></>
      : <Empty icon="ai-sparkle" title="No jobs yet">Select a layer in the editor and press the spark in its toolbar.</Empty>}
    <section className="grid gap-1 border-t border-line pt-5 text-sm"><h2 className="font-semibold">Need more?</h2><p className="max-w-[64ch] text-muted">A key of your own has no limit here, and you pay your provider directly. {v.own > 0 && `You ran ${v.own} ${v.own === 1 ? 'job' : 'jobs'} with your own key this month. `}<Link href="/connections#ai" className="underline underline-offset-2">Connect a key</Link></p></section></div>}</>;
}
