/** The mail apps on the home page, with what really changes in each. The facts are the ones the simulation of the editor uses. */
export const APPS = [
  { id: 'gmail', name: 'Gmail', text: 'Your web font is gone, so the title breaks at another place.', under: 'your design', alt: 'A magazine email in Gmail, with a plain serif in place of its own font', tall: 1100 / 900, at: [.62, .3], facts: [['Web fonts', 'Replaced'], ['Round corners', 'Kept'], ['Gradients', 'Kept'], ['Your dark colors', 'Ignored']] },
  { id: 'apple', name: 'Apple Mail', text: 'It shows everything you made. At night it uses your dark colors.', under: 'the same email at night', alt: 'A receipt in Apple Mail on a phone, exactly as it was designed', tall: 1400 / 780, at: [.6, .4], facts: [['Web fonts', 'Kept'], ['Round corners', 'Kept'], ['Gradients', 'Kept'], ['Your dark colors', 'Used']] },
  { id: 'outlook', name: 'Outlook on Windows', text: 'Corners turn square and your font is replaced. The columns stay in place.', under: 'your design', alt: 'A welcome email in Outlook on Windows, with square corners and a plain font', tall: 1100 / 900, at: [.36, .3], facts: [['Web fonts', 'Replaced'], ['Round corners', 'Square'], ['Gradients', 'Dropped'], ['Your dark colors', 'Ignored']] },
] as const;
export type App = (typeof APPS)[number];
