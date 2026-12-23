'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { app, openDemo } from '@/lib/client/app';
/** Shows only on a test site. One click, no email and no password. */
export function DemoButton({ to, className = 'btn btn-dark', children = 'Open demo' }: { to?: string; className?: string; children?: React.ReactNode }) {
  const on = app.use((s) => s.demo), router = useRouter(), [busy, setBusy] = useState(false); if (!on) return null;
  return <button type="button" className={className} disabled={busy} onClick={async () => { setBusy(true); if ((await openDemo()) && to) router.push(to); setBusy(false); }}>{busy ? 'Opening' : children}</button>;
}
