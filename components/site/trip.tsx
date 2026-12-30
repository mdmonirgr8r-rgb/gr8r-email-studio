import type { CSSProperties } from 'react';
import { LETTER, PLATE } from '../layout/logo';
/** How far somebody is: the letter of the sign travels along a dotted line, and lands in its plate with the last step. */
export const Trip = ({ at, of, className = '' }: { at: number; of: number; className?: string }) => <div className={className}><p role="status" className="sr-only">{at < of ? `Step ${at + 1} of ${of}` : 'Done'}</p>
  <div aria-hidden className="trip" style={{ '--p': at / of } as CSSProperties}><span className="trip-line" /><svg className="trip-plate" width={26} height={26} viewBox="0 0 32 32"><path fill="currentColor" d={PLATE} /></svg><svg className="trip-letter" width={26} height={26} viewBox="0 0 32 32"><path fill="#FE370B" d={LETTER} /></svg></div></div>;
