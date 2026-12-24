/** The weights that Google really offers, from its own list (fonts.google.com/metadata/fonts, December 2026). "i" at the end means that italics exist. Google refuses a whole font when one weight is asked for that it does not have. */
const HAVE: Record<string, string> = {
  '400': 'Abril Fatface, Anton, Bebas Neue, Bruno Ace, Bruno Ace SC, Gloock, Marcellus, Prata, Questrial, Rozha One, Varela Round, Young Serif',
  '100..900i': 'Albert Sans, Archivo, Asap, Azeret Mono, Bitter, Chivo, Exo 2, Fraunces, Hanken Grotesk, Inter, Jost, Libre Franklin, Montserrat, Noto Sans, Noto Serif, Overpass, Public Sans, Raleway, Roboto, Roboto Condensed, Roboto Serif, Saira, Urbanist, Work Sans',
  '400..900i': 'Alegreya, Bodoni Moda, Playfair Display, Schibsted Grotesk, Vollkorn',
  '100,300,400,500,700,800,900i': 'Alegreya Sans',
  '400,700i': 'Arvo, Cardo, Libre Caslon Text, Old Standard TT, PT Serif, Space Mono, Ubuntu Mono, Unna',
  '100,200,300,400,500,600,700,800,900i': 'Barlow, Barlow Condensed, Be Vietnam Pro, Fira Sans, Kanit, Poppins, Prompt',
  '200..800': 'Bricolage Grotesque, Dosis, Manrope, Oxanium',
  '400..700i': 'Brygada 1918, Cabin, Gelasio, Instrument Sans, Libre Baskerville, Lora',
  '400..900': 'Cinzel, Gabarito, Orbitron',
  '300..700': 'Comfortaa, Fira Code, Fredoka, Quicksand, Space Grotesk, Teko',
  '300..700i': 'Cormorant, Cormorant Garamond',
  '200..900i': 'Crimson Pro, Literata, Source Code Pro, Source Sans 3, Source Serif 4',
  '400,600,700i': 'Crimson Text',
  '300,400,500i': 'DM Mono',
  '100..1000i': 'DM Sans',
  '400i': 'DM Serif Display, Instrument Serif',
  '400..700': 'Domine',
  '400..800i': 'EB Garamond',
  '300..900i': 'Figtree, Merriweather, Red Hat Display, Rubik',
  '100..900': 'Heebo, League Spartan, Lexend, Onest, Outfit, Roboto Slab',
  '300,400,500,600,700': 'Hind',
  '100,200,300,400,500,600,700i': 'IBM Plex Mono',
  '100..700i': 'IBM Plex Sans, Josefin Sans, Roboto Mono',
  '200..900': 'Inconsolata, Unbounded',
  '100..800i': 'JetBrains Mono',
  '200..800i': 'Karla, Newsreader, Plus Jakarta Sans',
  '100,300,400,700,900i': 'Lato',
  '100..800': 'Martian Mono, Sora',
  '200..1000i': 'Mulish, Nunito, Nunito Sans',
  '300..800i': 'Open Sans',
  '200..700': 'Oswald',
  '100..1000': 'Roboto Flex',
  '200,300,400,500,600,700,800i': 'Spectral',
  '400..800': 'Syne',
  '200,300,400,600,700,900i': 'Titillium Web',
  '300,400,500,700i': 'Ubuntu',
  '300,400,500,600,700i': 'Zilla Slab',
};
const BY = new Map(Object.entries(HAVE).flatMap(([k, l]) => l.split(', ').map((n) => [n, k] as const)));
export interface Cuts { all: number[]; italic: boolean }
/** Null for a font that is not in the list, because then nobody can say. */
export function cutsOf(name: string): Cuts | null { const k = BY.get(name); if (!k) return null; const w = k.replace('i', ''), m = /^(\d+)\.\.(\d+)$/.exec(w); return { italic: k.endsWith('i'), all: m ? Array.from({ length: Math.floor((+m[2] - +m[1]) / 100) + 1 }, (_, i) => +m[1] + i * 100) : w.split(',').map(Number) }; }
/** The weight a browser would pick, by the rules of CSS: up to 500 the lighter neighbor comes first, above it the heavier one. */
export const nearest = (want: number, have: number[]) => have.reduce((a, b) => { const d = Math.abs(b - want) - Math.abs(a - want); return d < 0 || (d === 0 && (want > 500 ? b > a : b < a)) ? b : a; });
