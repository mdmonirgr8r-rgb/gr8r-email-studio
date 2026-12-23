import { parseDoc } from '../ops';
import type { EmailDoc } from '../schema';
import { A } from './a'; import { Bx } from './b'; import { Cx } from './c'; import { D } from './d'; import { E } from './e'; import { fresh } from './kit';
/** Server only. Premium designs must not end up in the browser bundle, so nothing on the client may import this file. */
export const BUILDERS: Record<string, () => EmailDoc> = { ...A, ...Bx, ...Cx, ...D, ...E };
export const templateById = (id: string): EmailDoc => { fresh(); return parseDoc(BUILDERS[id]()); };
