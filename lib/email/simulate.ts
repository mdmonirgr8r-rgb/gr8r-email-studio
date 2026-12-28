/** Imitates what a mail app keeps and drops, following its documented CSS support. It runs in this browser, so it is a simulation and never proof. */
export const CLIENTS = [
  { id: 'none', name: 'Browser', view: '', note: 'The finished file, as this browser draws it.' },
  { id: 'gmail', name: 'Gmail on the web', view: 'desktop', note: 'Web fonts are not loaded and dark mode styles are ignored.' },
  { id: 'gmail-app', name: 'Gmail app', view: 'mobile', note: 'Web fonts are not loaded. In dark mode the app recolors light emails itself, which is imitated here.' },
  { id: 'apple', name: 'Apple Mail', view: 'desktop', note: 'Shows web fonts, dark mode styles, shadows and gradients.' },
  { id: 'iphone', name: 'iPhone Mail', view: 'mobile', note: 'Shows web fonts and dark mode styles.' },
  { id: 'outlook', name: 'Outlook for Windows, classic', view: 'desktop', note: 'Drawn with Word. No rounded corners, shadows, gradients or web fonts, and GIFs show a still image.' },
  { id: 'outlook-web', name: 'New Outlook and Outlook.com', view: 'desktop', note: 'No web fonts. Its own dark mode changes light backgrounds, which is imitated here.' },
  { id: 'yahoo', name: 'Yahoo Mail', view: 'desktop', note: 'Web fonts are not loaded and dark mode styles are ignored.' },
] as const;
export type ClientId = (typeof CLIENTS)[number]['id'];
/** Many readers see an email without pictures first. What is left is the alt text, the colors and the words. */
export const withoutImages = (h: string) => h.replace(/(<img\b[^>]*\ssrc=")[^"]*"/gi, '$1data:,"').replace(/\sbackground="[^"]*"/gi, '').replace(/(@import\s+)?url\([^)]*\)/gi, (all, font?: string) => (font ? all : 'none')).replace('</head>', '<style>img{background:#f1f1f3!important;color:#4a4b52!important;font:13px/1.4 Arial,sans-serif!important;outline:1px solid #d9d9dd;outline-offset:-1px;min-height:28px}*{background-image:none!important}</style></head>');
/** A phone shows no scroll bar beside the email. Scrolling itself stays. */
export const asPhone = (h: string) => h.replace('</head>', '<style>html{scrollbar-width:none}html::-webkit-scrollbar{display:none}</style></head>');
const DARK = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g;
/** `light` and `dark` are the two files the server compiled. */
export function simulate(light: string, dark: string, id: ClientId, isDark: boolean): string {
  /* Light has to stay light on a computer that is set to dark, so the rules for dark mode leave the light view. */
  const day = light.replace(DARK, '').replace(/<source\b[^>]*prefers-color-scheme: dark[^>]*>/g, '').replace(/content="light dark"/g, 'content="light"'); if (id === 'none' || id === 'apple' || id === 'iphone') return isDark ? dark : day; let h = day;
  const drop = (s: string) => s.replace(/<link[^>]*fonts\.googleapis[^>]*>/gi, '').replace(/@import url\([^)]*\);?/gi, ''); h = drop(h);
  /* Only Apple Mail knows these rules. */ h = h.replace(/@supports[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  if (id === 'outlook') { h = h.replace(/<!--\[if !mso\]><!-->[\s\S]*?<!--<!\[endif\]-->/g, '').replace(/<!--\[if (?:mso|gte mso \d+|\(?mso\)?[^\]]*)\]>([\s\S]*?)<!\[endif\]-->/g, (_, x: string) => x.replace(/<xml\b[\s\S]*?<\/xml>/gi, '').replace(/<\/?(v|o|w):[^>]*>/g, '')).replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, ''); h = h.replace('</head>', '<style>*{border-radius:0!important;box-shadow:none!important;background-image:none!important;opacity:1!important}.mj-outlook-group-fix{width:100%!important}.only-m{display:none!important}</style></head>'); return h; }
  if (isDark && (id === 'gmail-app' || id === 'outlook-web')) h = h.replace('</head>', '<style>html{background:#fff;filter:invert(.9) hue-rotate(180deg)}img,video,[style*="background-image"],[background]{filter:invert(1.1) hue-rotate(180deg)}</style></head>'); return h;
}
