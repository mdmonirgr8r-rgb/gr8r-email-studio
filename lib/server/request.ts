import { AsyncLocalStorage } from 'node:async_hooks';
/** The request that is being answered, so the check of a team role happens where the person is looked up and no route can forget it. */
export const current = new AsyncLocalStorage<Request>();
