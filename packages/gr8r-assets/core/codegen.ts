import type { Glyph } from './types';
import { renderIcon, type RenderOptions } from './render';
export const FORMATS = ['svg', 'svg-min', 'jsx', 'tsx', 'vue', 'svelte', 'html', 'css', 'js', 'ts', 'symbol', 'datauri', 'animated-svg', 'css-animation', 'react-animated'] as const;
export type Format = (typeof FORMATS)[number];
export const FORMAT_INFO: Record<Format, { name: string; ext: string; animated?: boolean }> = {
  svg: { name: 'SVG, layered', ext: 'svg' }, 'svg-min': { name: 'SVG, optimized', ext: 'svg' }, jsx: { name: 'React JSX', ext: 'jsx' }, tsx: { name: 'React TSX', ext: 'tsx' }, vue: { name: 'Vue', ext: 'vue' }, svelte: { name: 'Svelte', ext: 'svelte' },
  html: { name: 'HTML', ext: 'html' }, css: { name: 'CSS', ext: 'css' }, js: { name: 'JavaScript', ext: 'js' }, ts: { name: 'TypeScript', ext: 'ts' }, symbol: { name: 'SVG symbol', ext: 'svg' }, datauri: { name: 'Data URI', ext: 'txt' },
  'animated-svg': { name: 'Animated SVG', ext: 'svg', animated: true }, 'css-animation': { name: 'CSS animation', ext: 'css', animated: true }, 'react-animated': { name: 'React, animated', ext: 'tsx', animated: true },
};
export const pascal = (id: string) => { const s = id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(''); return /^\d/.test(s) ? `Icon${s}` : s; };
/** Indent markup so layers read as a tree. */
export function pretty(svg: string): string {
  let depth = 0;
  return svg.replace(/>\s*</g, '>\n<').split('\n').map((l) => { if (/^<\//.test(l)) depth--; const s = '  '.repeat(Math.max(0, depth)) + l; if (/^<[^/!?]/.test(l) && !/\/>$/.test(l) && !/<\/[^>]+>$/.test(l)) depth++; return s; }).join('\n');
}
/** Smallest faithful markup: layer names and wrappers removed, ids kept only where referenced. */
export function optimize(svg: string): string {
  const used = new Set([...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]));
  let s = svg.replace(/ id="([^"]+)"/g, (m, id) => (used.has(id) ? m : '')).replace(/ aria-hidden="true"/, '');
  for (let i = 0; i < 6; i++) s = s.replace(/<g>((?:(?!<\/?g[ >]).)*)<\/g>/g, '$1');
  [...used].forEach((id, i) => { s = s.split(`id="${id}"`).join(`id="${idFor(svg, i)}"`).split(`url(#${id})`).join(`url(#${idFor(svg, i)})`); });
  return s;
}
/** Short but icon-specific ids, so two optimized icons on one page never share a gradient. */
const idFor = (svg: string, i: number) => { let h = 5381; for (let k = 0; k < svg.length; k++) h = ((h * 33) ^ svg.charCodeAt(k)) >>> 0; return `l${h.toString(36)}${i.toString(36)}`; };
const jsxAttrs = (s: string) => s.replace(/ (stroke-width|stroke-linecap|stroke-linejoin|stroke-dasharray|stroke-dashoffset|fill-rule|clip-rule|clip-path|stop-color|stop-opacity|flood-color|flood-opacity|shape-rendering|fill-opacity|stroke-opacity)=/g, (_, a) => ` ${a.replace(/-(\w)/g, (_m: string, c: string) => c.toUpperCase())}=`).replace(/ class=/g, ' className=').replace(/<style>([\s\S]*?)<\/style>/g, (_m, css) => `<style>{${JSON.stringify(css)}}</style>`);
export function generate(g: Glyph, fmt: Format, o: RenderOptions): string {
  const animated = !!FORMAT_INFO[fmt].animated, name = pascal(g.id), size = o.size ?? 24, uid = o.uid ?? `gr8r-${g.id}`;
  const svg = renderIcon(g, { ...o, uid, motion: animated ? o.motion : null, time: undefined });
  const min = optimize(svg), open = /^<svg[^>]*>/.exec(svg)![0], inner = svg.slice(open.length, -6), vb = /viewBox="([^"]+)"/.exec(open)![1];
  const jsxBody = (ts: boolean) => {
    const body = pretty(jsxAttrs(inner)).split('\n').map((l) => `      ${l}`).join('\n');
    return `${ts ? "import type { SVGProps } from 'react';\n\nexport interface " + name + "IconProps extends SVGProps<SVGSVGElement> {\n  size?: number | string;\n  title?: string;\n}\n\n" : ''}export function ${name}Icon({ size = ${size}, title, ...props }${ts ? `: ${name}IconProps` : ''}) {\n  return (\n    <svg${animated ? ` id="${uid}"` : ''} width={size} height={size} viewBox="${vb}" fill="none" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} {...props}>\n${body}\n    </svg>\n  );\n}\n`;
  };
  const uri = () => `data:image/svg+xml,${encodeURIComponent(min).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'")}`;
  switch (fmt) {
    case 'svg': case 'animated-svg': return pretty(svg);
    case 'svg-min': return min;
    case 'jsx': return jsxBody(false);
    case 'tsx': case 'react-animated': return jsxBody(true);
    case 'vue': return `<script setup lang="ts">\nwithDefaults(defineProps<{ size?: number | string; title?: string }>(), { size: ${size} });\n</script>\n\n<template>\n  <svg :width="size" :height="size" viewBox="${vb}" fill="none" :role="title ? 'img' : undefined" :aria-label="title" :aria-hidden="title ? undefined : true">\n${pretty(inner).split('\n').map((l) => `    ${l}`).join('\n')}\n  </svg>\n</template>\n`;
    case 'svelte': return `<script lang="ts">\n  let { size = ${size}, title = undefined, ...rest }: { size?: number | string; title?: string } = $props();\n</script>\n\n<svg width={size} height={size} viewBox="${vb}" fill="none" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} {...rest}>\n${pretty(inner).split('\n').map((l) => `  ${l}`).join('\n')}\n</svg>\n`;
    case 'html': return `<span class="gr8r-icon" role="img" aria-label="${g.name}">\n${pretty(svg)}\n</span>\n`;
    case 'css': return /currentColor/.test(svg)
      ? `.icon-${g.id} {\n  display: inline-block;\n  width: ${size}px;\n  height: ${size}px;\n  background: currentColor;\n  mask: url("${uri().replace(/currentColor/g, 'black')}") center / contain no-repeat;\n}\n`
      : `.icon-${g.id} {\n  display: inline-block;\n  width: ${size}px;\n  height: ${size}px;\n  background: url("${uri()}") center / contain no-repeat;\n}\n`;
    case 'js': case 'ts': { const v = pascal(g.id)[0].toLowerCase() + pascal(g.id).slice(1), ts = fmt === 'ts'; return `export const ${v}Svg${ts ? ': string' : ''} = ${JSON.stringify(min)};\n\n/** Create a fresh <svg> element. */\nexport function create${name}Icon(size${ts ? ': number' : ''} = ${size})${ts ? ': SVGSVGElement' : ''} {\n  const doc = new DOMParser().parseFromString(${v}Svg, 'image/svg+xml');\n  const el = document.importNode(doc.documentElement, true)${ts ? ' as unknown as SVGSVGElement' : ''};\n  el.setAttribute('width', String(size));\n  el.setAttribute('height', String(size));\n  return el;\n}\n`; }
    case 'symbol': return toSprite([{ id: g.id, svg }]) + `\n\n<!-- Use it anywhere on the page -->\n<svg width="${size}" height="${size}" aria-hidden="true"><use href="#gr8r-${g.id}" /></svg>\n`;
    case 'datauri': return uri();
    case 'css-animation': return /<style>([\s\S]*?)<\/style>/.exec(svg)?.[1].replace(/}(?=[@#.])/g, '}\n').replace(/\{(?=\d)/g, '{\n  ').replace(/\}(?=\d)/g, '}\n  ') + '\n' ;
  }
}
export function toSprite(items: { id: string; svg: string }[]): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0" aria-hidden="true">\n${items.map(({ id, svg }) => { const open = /^<svg[^>]*>/.exec(svg)![0]; return `  <symbol id="gr8r-${id}" viewBox="${/viewBox="([^"]+)"/.exec(open)![1]}" fill="none">${svg.slice(open.length, -6)}</symbol>`; }).join('\n')}\n</svg>`;
}
/** Structural checks run over every asset by the ingestion pipeline. */
export function validateSvg(svg: string): string[] {
  const bad: string[] = [], ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  if (!/^<svg [^>]*viewBox="[-\d. ]+"/.test(svg)) bad.push('missing viewBox');
  if (new Set(ids).size !== ids.length) bad.push(`duplicate ids: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
  for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) if (!ids.includes(ref)) bad.push(`dangling ref ${ref}`);
  // Layer names are words, and one icon is called Infinity, so only look at values.
  if (/NaN|undefined|null|Infinity/.test(svg.replace(/(id="|#)[^"\s{)]*/g, ''))) bad.push('invalid value');
  if (/<script|\son\w+=|javascript:/i.test(svg)) bad.push('active content');
  const stack: string[] = [];
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) { if (m[3]) continue; if (m[1]) { if (stack.pop() !== m[2]) { bad.push(`unbalanced </${m[2]}>`); break; } } else stack.push(m[2]); }
  if (stack.length) bad.push('unclosed tags');
  return bad;
}
