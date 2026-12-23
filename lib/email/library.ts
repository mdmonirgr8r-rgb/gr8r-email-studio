import { z } from 'zod';
import { color, fontId } from './schema';
/** What one person keeps for all their emails: colors, text styles, favorite templates, saved pictures and the MCP tools they turned off. */
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/), set = z.object({ font: z.union([z.enum(['heading', 'body']), fontId]).optional(), size: z.number().min(8).max(320).optional(), msize: z.number().min(8).max(200).optional(), weight: z.number().int().min(100).max(900).optional(), lh: z.number().min(.7).max(3).optional(), ls: z.number().min(-24).max(20).optional(), color: color.optional(), deco: z.enum(['none', 'underline', 'line-through']).optional(), tcase: z.enum(['upper', 'lower', 'title']).optional(), italic: z.boolean().optional() });
const shape = { colors: z.array(hex).max(40), styles: z.array(z.object({ name: z.string().trim().min(1).max(40), set })).max(30), favorites: z.array(z.string().max(60)).max(100), toolsOff: z.array(z.string().max(60)).max(60), assets: z.array(z.object({ name: z.string().max(120), src: z.string().max(2000).regex(/^(https:\/\/|\/(email|api\/email)\/)/), ratio: z.number().min(.1).max(10).optional(), still: z.string().max(2000).optional(), alt: z.string().max(400).optional(), w: z.number().min(1).max(800).optional() })).max(100) };
export const libraryPatch = z.object(shape).partial();
export const librarySchema = z.object({ colors: shape.colors.default([]), styles: shape.styles.default([]), favorites: shape.favorites.default([]), toolsOff: shape.toolsOff.default([]), assets: shape.assets.default([]) });
export type Library = z.infer<typeof librarySchema>;
export const emptyLibrary = (): Library => ({ colors: [], styles: [], favorites: [], toolsOff: [], assets: [] });
