import type { CSSProperties } from 'react';
import { TEMPLATE_META } from '@/lib/email/templates/meta';
export type Cell = [kind: 'fine' | 'hatch' | 'lit', x: number, y: number, w?: number, h?: number];
/** The grid behind a section, with a few of its cells drawn finer. Cells count from the middle of the page. */
export const Paper = ({ cells = [] }: { cells?: Cell[] }) => <div className="paper" aria-hidden>{cells.map(([k, x, y, w = 1, h = 1]) => <i key={`${k}${x}${y}`} className={k} style={{ '--x': x, '--y': y, '--w': w, '--h': h } as CSSProperties} />)}</div>;
export const count = () => TEMPLATE_META.filter((t) => !t.pro).length;
