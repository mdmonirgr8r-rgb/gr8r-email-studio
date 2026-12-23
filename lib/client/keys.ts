'use client';
/** Shortcuts are written with Ctrl in the code. On a Mac they show the keys that are on its keyboard. */
export const isMac = () => typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test((navigator as { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? '');
const MAC: [RegExp, string][] = [[/\bCtrl\b/g, '⌘'], [/\bShift\b/g, '⇧'], [/\bAlt\b/g, '⌥'], [/\bDel\b/g, '⌫'], [/\bEnter\b/g, '↩']];
export const kbd = (s: string) => (isMac() ? MAC.reduce((x, [a, b]) => x.replace(a, b), s) : s);
