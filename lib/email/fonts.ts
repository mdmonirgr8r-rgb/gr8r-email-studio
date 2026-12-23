/** Fonts for email. System fonts work everywhere. Web fonts load in Apple Mail, iOS and a few others, and fall back in Gmail and Outlook. */
export interface EmailFont { id: string; name: string; stack: string; google?: string; group: 'Works everywhere' | 'Web font'; kind: 'sans' | 'serif' | 'mono' | 'display' }
const sans = 'Helvetica, Arial, sans-serif', serif = "Georgia, 'Times New Roman', serif", mono = "'Courier New', Courier, monospace";
const web = (id: string, name: string, kind: EmailFont['kind'], fall: string, axis: string): EmailFont => ({ id, name, stack: `'${name}', ${fall}`, google: `${name.replace(/ /g, '+')}:${axis}`, group: 'Web font', kind });
export const FONTS: EmailFont[] = [
  { id: 'helvetica', name: 'Helvetica', stack: "'Helvetica Neue', Helvetica, Arial, sans-serif", group: 'Works everywhere', kind: 'sans' }, { id: 'georgia', name: 'Georgia', stack: serif, group: 'Works everywhere', kind: 'serif' }, { id: 'times', name: 'Times', stack: "'Times New Roman', Times, serif", group: 'Works everywhere', kind: 'serif' }, { id: 'verdana', name: 'Verdana', stack: 'Verdana, Geneva, sans-serif', group: 'Works everywhere', kind: 'sans' }, { id: 'courier', name: 'Courier', stack: mono, group: 'Works everywhere', kind: 'mono' },
  web('inter', 'Inter', 'sans', sans, 'wght@400;500;600;700'), web('manrope', 'Manrope', 'sans', sans, 'wght@400;500;600;700;800'), web('dmsans', 'DM Sans', 'sans', sans, 'wght@400;500;700'), web('jost', 'Jost', 'sans', sans, 'wght@400;500;600'), web('grotesk', 'Space Grotesk', 'sans', sans, 'wght@400;500;700'), web('archivo', 'Archivo', 'display', sans, 'wght@400;600;800;900'), web('syne', 'Syne', 'display', sans, 'wght@500;700;800'), web('anton', 'Anton', 'display', "Impact, 'Arial Narrow', sans-serif", 'wght@400'),
  web('instrument', 'Instrument Serif', 'serif', serif, 'ital@0;1'), web('playfair', 'Playfair Display', 'serif', serif, 'wght@400;600;800'), web('cormorant', 'Cormorant Garamond', 'serif', serif, 'wght@400;500;600'), web('bodoni', 'Bodoni Moda', 'serif', serif, 'wght@400;600;800'), web('newsreader', 'Newsreader', 'serif', serif, 'wght@400;500;600'), web('plexmono', 'IBM Plex Mono', 'mono', mono, 'wght@400;500;600'),
];
export const FONT_IDS = FONTS.map((f) => f.id);
export const FONT_MAP = new Map(FONTS.map((f) => [f.id, f]));
/** Any other Google font, written as g:Name:kind. The kind decides what Gmail and Outlook show instead. */
export const CUSTOM_FONT = /^g:([A-Za-z0-9][A-Za-z0-9 ]{1,39}):(sans|serif|mono)$/;
export function fontOf(id: string): EmailFont { const f = FONT_MAP.get(id), m = f ? null : CUSTOM_FONT.exec(id); return f ?? (m ? web(id, m[1], m[2] as 'sans', { sans, serif, mono }[m[2] as 'sans'], 'wght@400;700') : FONTS[0]); }
export const fontCss = (id: string) => fontOf(id).stack;
export const fontUrl = (id: string) => { const g = fontOf(id).google; return g ? `https://fonts.googleapis.com/css2?family=${g}&display=swap` : ''; };
