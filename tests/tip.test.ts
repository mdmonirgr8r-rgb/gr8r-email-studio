/** The words of a tooltip and its shortcut. The brackets belong to neither. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { split } from '@/components/tip';
test('a shortcut stands on its own, without a bracket', () => {
  for (const [x, text, keys] of [['Undo (Ctrl Z)', 'Undo', 'Ctrl Z'], ['Undo (⌘ Z)', 'Undo', '⌘ Z'], ['Dark mode preview (Shift D)', 'Dark mode preview', 'Shift D'], ['Desktop (Alt 1)', 'Desktop', 'Alt 1'], ['Hand tool (H)', 'Hand tool', 'H'], ['Redo (Ctrl Shift Z)', 'Redo', 'Ctrl Shift Z'], ['Zoom out (Ctrl -)', 'Zoom out', 'Ctrl -'], ['Undo  Ctrl Z', 'Undo', 'Ctrl Z']]) assert.deepEqual(split(x), { text, keys }, x);
});
test('words in brackets that are no shortcut stay where they are', () => { for (const x of ['Campaigns', 'Spring sale (copy)', 'Client (2027)', '']) assert.deepEqual(split(x), { text: x, keys: '' }, x); });
