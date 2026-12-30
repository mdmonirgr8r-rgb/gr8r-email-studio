import type { CSSProperties } from 'react';
import { LETTER, PLATE } from '../layout/logo';
/** The way of the letter, from outside to 0, 0. Both ways end level and from the right, so it slides into the corner of its plate. */
const WAYS = { far: 'M880 250C760 130 610 60 505 118C425 162 430 262 500 262C585 262 570 88 420 22C330 -16 150 0 0 0', near: 'M330 -120C270 -40 215 62 150 60C100 58 92 0 0 0' };
/** One letter that flies in and lands in the sign. It moves once, when the page opens, and never covers words. */
export function Flight({ size = 64, near, className = '' }: { size?: number; /** A short way, for a narrow column. */ near?: boolean; className?: string }) {
  const d = near ? WAYS.near : WAYS.far, u = size / 32, id = near ? 'fl-n' : 'fl-f';
  return <span aria-hidden className={`flight ${className}`} style={{ width: size, height: size, '--way': `path("${d}")`, '--time': near ? '1.5s' : '2.3s' } as CSSProperties}><svg className="flight-plate" width={size} height={size} viewBox="0 0 32 32"><path fill="currentColor" d={PLATE} /></svg>
    <span className="flight-at" style={{ left: 20 * u, top: 12 * u }}><svg className="flight-trail" width="1800" height="1000" viewBox="-900 -500 1800 1000"><mask id={id} maskUnits="userSpaceOnUse" x="-900" y="-500" width="1800" height="1000"><path d={d} pathLength={1} /></mask><path d={d} mask={`url(#${id})`} /></svg><svg className="flight-letter" width={20 * u} height={20 * u} viewBox="10 2 20 20"><path fill="#FE370B" d={LETTER} /></svg></span></span>;
}
