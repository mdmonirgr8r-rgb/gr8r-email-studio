/** What the large mail apps do with each part of a design. Compared in September 2026 with the public list at caniemail.com, and with what our own simulation does. */
export type Fits = 'yes' | 'some' | 'no';
export const APPS = [['gmail', 'Gmail'], ['apple', 'Apple Mail'], ['outlook', 'Outlook for Windows'], ['outlook-new', 'New Outlook'], ['yahoo', 'Yahoo Mail']] as const;
/** The answers stand in the order of APPS. The last word is what an email from Letterplate does where the answer is no. */
export const SUPPORT: { name: string; note: string; rows: [what: string, fits: [Fits, Fits, Fits, Fits, Fits], instead: string][] }[] = [
  { name: 'Type and color', note: 'Most readers never see your own font.', rows: [
    ['Web fonts', ['no', 'yes', 'no', 'no', 'no'], 'A font that every computer has. You choose it in the font list.'],
    ['Your own dark colors', ['no', 'yes', 'no', 'some', 'no'], 'The light colors, which some apps then turn dark in their own way.'],
    ['Shadow on letters', ['no', 'yes', 'no', 'no', 'yes'], 'Plain letters.'],
    ['Gradient in letters', ['no', 'yes', 'no', 'no', 'no'], 'The solid text color.'],
  ] },
  { name: 'Shapes and effects', note: 'Classic Outlook for Windows draws with Word, and Word knows none of these.', rows: [
    ['Round corners', ['yes', 'yes', 'no', 'yes', 'some'], 'Square corners. The button still works.'],
    ['Shadows', ['some', 'yes', 'no', 'yes', 'no'], 'The same box without a shadow.'],
    ['Gradients', ['yes', 'yes', 'no', 'no', 'no'], 'The solid color below it.'],
    ['Pictures behind text', ['yes', 'yes', 'some', 'yes', 'some'], 'The background color of the section.'],
    ['See-through parts', ['yes', 'yes', 'no', 'yes', 'yes'], 'Full strength.'],
    ['Glass and blur behind', ['no', 'yes', 'no', 'no', 'no'], 'A solid color, mixed to look the same.'],
    ['Noise, shaders and 3D on pictures', ['yes', 'yes', 'yes', 'yes', 'yes'], 'Nothing is missing. They are part of the picture.'],
  ] },
  { name: 'Things that move', note: 'Say everything in the first picture, and nobody misses anything.', rows: [
    ['GIFs', ['yes', 'yes', 'some', 'yes', 'yes'], 'The first picture. We put the whole message into it.'],
    ['Countdowns', ['yes', 'yes', 'some', 'yes', 'yes'], 'The time that was left when the email was opened.'],
    ['Animation in code', ['no', 'yes', 'no', 'no', 'no'], 'We do not use it. A GIF takes its place.'],
    ['Video', ['no', 'some', 'no', 'no', 'no'], 'We do not use it. A picture with a link does the job.'],
  ] },
  { name: 'Layout', note: 'Tables are old, and they work everywhere.', rows: [
    ['Columns', ['yes', 'yes', 'yes', 'yes', 'yes'], 'Nothing is missing. Each one is a table.'],
    ['Other sizes on a phone', ['some', 'yes', 'no', 'some', 'some'], 'The desktop version, made narrower. Classic Outlook only runs on computers.'],
    ['WebP pictures', ['some', 'yes', 'no', 'yes', 'yes'], 'Send JPG or PNG. The check points at the others.'],
  ] },
];
