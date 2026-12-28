'use client';
import { applyOrder } from '@/lib/email/templates/facets';
import { applyShelf, type TemplateChanges } from '@/lib/email/templates/meta';
import { applyLimits, type LimitChanges } from '@/lib/plans';
/** Puts what staff changed in place before the first render, so the browser starts with the same lists as the server. */
export function Shelf({ limits, shelf, first, children }: { limits: LimitChanges; shelf: TemplateChanges; first: string[]; children: React.ReactNode }) { applyLimits(limits); applyShelf(shelf); applyOrder(first); return children; }
