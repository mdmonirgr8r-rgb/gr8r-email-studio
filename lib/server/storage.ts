import { testStage } from './testing';
/**
 * Where accounts and their work are kept. 'missing' is a hosted server without DATABASE_URL. Its own disk is private to one instance and is thrown away
 * with it, so nothing is written there: a refused save can be repeated, a save that disappears later cannot.
 * 'demo' is the one exception: a private test site (GR8R_STAGE=staging, never production) may run without a database. It keeps work in memory, says so on every
 * page, and takes no real accounts.
 */
export const storageMode = (): 'postgres' | 'local' | 'missing' | 'demo' => (process.env.DATABASE_URL ? 'postgres' : process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY ? (testStage() === 'staging' ? 'demo' : 'missing') : 'local');
