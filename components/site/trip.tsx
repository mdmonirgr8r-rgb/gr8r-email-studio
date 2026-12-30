import type { CSSProperties } from 'react';
/** How far somebody is: a line that fills, with one square at its head. */
export const Trip = ({ at, of, className = '' }: { at: number; of: number; className?: string }) => <div className={className}><p role="status" className="sr-only">{at < of ? `Step ${at + 1} of ${of}` : 'Done'}</p><div aria-hidden className="trip" style={{ '--p': at / of } as CSSProperties}><i /></div></div>;
