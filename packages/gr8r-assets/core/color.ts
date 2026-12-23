export const HEX = /^#[0-9a-f]{6}$/i;
/** Accept #rgb / #rrggbb / currentColor. Anything else is rejected, so colors can never carry markup. */
export function safeColor(v: string | undefined, fallback: string): string {
  if (!v) return fallback;
  if (v === 'currentColor') return v;
  if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + [...v.slice(1)].map((c) => c + c).join('');
  return HEX.test(v) ? v : fallback;
}
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  if (!HEX.test(a) || !HEX.test(b)) return a;
  const x = rgb(a), y = rgb(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
export const light = (h: string, t: number) => mix(h, '#ffffff', t);
export const dark = (h: string, t: number) => mix(h, '#0b0b24', t);
export const PALETTE: Record<string, [string, string]> = {
  violet: ['#625BEE', '#F59EC4'], blue: ['#2F7BFF', '#7FD4FF'], teal: ['#12A594', '#B8E45C'], green: ['#1EAD80', '#FFD35C'],
  amber: ['#F59A12', '#FF6B5B'], coral: ['#F2553D', '#FFC24B'], pink: ['#E5489B', '#8C7BFF'], slate: ['#3D4663', '#8FA6FF'],
};
const BY_CATEGORY: Record<string, keyof typeof PALETTE> = {
  Interface: 'violet', Arrows: 'blue', Actions: 'violet', Communication: 'blue', 'Files & Documents': 'blue', Business: 'slate', Finance: 'green',
  'E-commerce': 'coral', Technology: 'violet', Development: 'slate', Devices: 'blue', Security: 'teal', Healthcare: 'coral', Education: 'amber', Media: 'pink',
  Social: 'pink', Charts: 'violet', Navigation: 'teal', Weather: 'blue', Nature: 'green', Food: 'amber', Travel: 'teal', Transport: 'blue', Home: 'amber',
  Tools: 'slate', Design: 'pink', Productivity: 'violet', Accessibility: 'blue', Science: 'teal', Gaming: 'violet',
  'Smart Home': 'amber', 'AI & Automation': 'violet', Robotics: 'slate', 'Audio Equipment': 'pink', 'Video Conferencing': 'blue', 'Cloud & Data': 'blue', Privacy: 'teal',
  'Digital Payments': 'green', Logistics: 'coral', Energy: 'green', Engineering: 'slate', Architecture: 'amber', 'Professional Services': 'teal', Sports: 'coral',
  Agriculture: 'green', Photography: 'slate', 'Industrial Equipment': 'amber', 'Clothing & Fashion': 'pink', Kitchen: 'coral', Networking: 'blue',
  Space: 'violet', 'Kids & Toys': 'amber', 'Beauty & Care': 'pink', 'Camping & Outdoors': 'green', Holidays: 'coral', 'Sea Life': 'teal', 'Musical Instruments': 'pink',
  'File Types': 'blue', Folders: 'blue', 'Calendar & Events': 'coral', 'Map Markers': 'teal', 'Topics & Messages': 'violet', 'Insurance & Protection': 'teal', 'Apps & Screens': 'slate', 'Records & Cards': 'amber',
  Shipments: 'amber', Tickets: 'pink', 'Giving & Care': 'pink', 'Symbols & Badges': 'violet', Awards: 'amber', 'Signs & Flags': 'green', Systems: 'slate', Containers: 'teal', Merchandise: 'violet', Places: 'coral', 'Learning & Talks': 'blue', Discovery: 'violet',
};
const BY_ID: Record<string, keyof typeof PALETTE> = { heart: 'coral', star: 'amber', sun: 'amber', fire: 'coral', bell: 'amber', trash: 'coral', gift: 'pink', lightbulb: 'amber', crown: 'amber', trophy: 'amber', leaf: 'green', moon: 'slate', check: 'green', 'circle-check': 'green', 'circle-x': 'coral', close: 'coral', 'alert-triangle': 'amber', coffee: 'coral', apple: 'coral', cherry: 'coral', folder: 'blue', 'cloud-sun': 'amber', paw: 'amber', butterfly: 'pink', flower: 'pink', key: 'amber', planet: 'pink', bug: 'coral', mushroom: 'coral', wine: 'pink' };
export const autoColors = (id: string, category: string, base?: string) => PALETTE[BY_ID[id] ?? (base && BY_ID[base]) ?? BY_CATEGORY[category] ?? 'violet'];
