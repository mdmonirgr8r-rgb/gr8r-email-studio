'use client';
import { data, load, type ListKey } from '@/lib/client/email-data';
import { Failed } from '../ui';
/** Shown while a list loads. When it did not load, it says why and offers another try. */
export function Wait({ k, text = 'Loading' }: { k: ListKey; text?: string }) { const bad = data.use((s) => s.failed[k]); return bad ? <Failed text={bad} onRetry={() => { data.set((s) => ({ failed: { ...s.failed, [k]: undefined } })); void load(k, true); }} /> : <p role="status" className="text-sm text-muted">{text}</p>; }
