'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
/**
 * One tooltip for the whole app. It takes over every `title`, so the box of the browser never shows, and waits 400 ms for the mouse.
 * With the keyboard it comes as soon as a control has the focus. A shortcut in brackets at the end stands on its own, in a quieter color.
 */
const KEY = /^(.*?)(?:\s{2,}|\s\()((?:(?:Ctrl|Shift|Alt|⌘|⇧|⌥|⌫|↩|Del|Esc|Enter|Tab|F\d{1,2}|[A-Z?\\]|[↑↓←→])(?:[ +,].*?)?))\)?$/;
const WAIT = 400;
/** The words and the shortcut of a tooltip, without the brackets around it. */
export function split(x: string) { const m = KEY.exec(x); return { text: m ? m[1] : x, keys: m?.[2] ?? '' }; }
/** Only the words a person can see. A name that is kept for screen readers alone is one pixel wide, so it does not count. */
const seen = (el: HTMLElement) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), l: string[] = []; while (w.nextNode()) { const r = w.currentNode.parentElement!.getBoundingClientRect(); if (r.width > 2 && r.height > 2) l.push(w.currentNode.nodeValue ?? ''); } return l.join('').trim(); };
/** Moves the title out of the reach of the browser. A control without any other name keeps it as its name. */
function claim(el: HTMLElement) { const t = el.getAttribute('title'); if (t === null) return; el.removeAttribute('title'); if (!t) return; el.dataset.tip = t; if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby') && /* A field with a label has its name already. */ !(el as HTMLInputElement).labels?.length && !(el.textContent ?? '').trim() && /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(el.tagName)) el.setAttribute('aria-label', split(t).text); }
export function Tip() {
  const [at, setAt] = useState<{ text: string; keys: string; r: DOMRect; host: Element } | null>(null), box = useRef<HTMLDivElement>(null), [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined, now: HTMLElement | null = null, warm = 0; const hide = () => { clearTimeout(t); if (now) warm = Date.now(); now = null; setAt(null); };
    const show = (el: HTMLElement) => { claim(el); const x = el.dataset.tip; if (!x || !el.isConnected) return; const { text, keys } = split(x); /* A tooltip that repeats the words on the button says nothing. */ if (!keys && seen(el) === x) return; now = el; setAt({ text, keys, r: el.getBoundingClientRect(), host: el.closest('dialog[open]') ?? document.body }); };
    const over = (e: PointerEvent) => { if (e.pointerType === 'touch') return; const el = (e.target as Element | null)?.closest?.<HTMLElement>('[title]:not(iframe),[data-tip]') ?? null; if (el === now && el) return; if (el) claim(el); clearTimeout(t); if (now) hide(); if (el) t = setTimeout(() => show(el), Date.now() - warm < 300 ? 60 : WAIT); };
    const focus = (e: FocusEvent) => { const el = e.target as HTMLElement; if (!el.matches?.('[title]:not(iframe),[data-tip]') || !el.matches(':focus-visible') || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return; clearTimeout(t); show(el); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' || !/^(Shift|Control|Alt|Meta|Tab)$/.test(e.key)) hide(); }, out = (e: PointerEvent) => { if (!e.relatedTarget) hide(); };
    addEventListener('pointerover', over, true); addEventListener('pointerout', out, true); addEventListener('pointerdown', hide, true); addEventListener('focusin', focus); addEventListener('focusout', hide); addEventListener('keydown', esc, true); addEventListener('scroll', hide, true); addEventListener('blur', hide);
    return () => { clearTimeout(t); removeEventListener('pointerover', over, true); removeEventListener('pointerout', out, true); removeEventListener('pointerdown', hide, true); removeEventListener('focusin', focus); removeEventListener('focusout', hide); removeEventListener('keydown', esc, true); removeEventListener('scroll', hide, true); removeEventListener('blur', hide); };
  }, []);
  /* Open first, because a closed popover has no size. Then measure, then place: under the control, or above it when there is no room. A popover is on the top layer, so a dialog does not cover it. */
  useLayoutEffect(() => {
    const el = box.current as (HTMLDivElement & { showPopover?: () => void }) | null; if (!at || !el) { setPos(null); return; } try { el.showPopover?.(); } catch { /* already open */ }
    const b = el.getBoundingClientRect(), r = at.r, below = r.bottom + 7 + b.height <= innerHeight - 4; setPos({ left: Math.max(6, Math.min(r.left + r.width / 2 - b.width / 2, innerWidth - b.width - 6)), top: below ? r.bottom + 7 : Math.max(4, r.top - b.height - 7) });
  }, [at]);
  if (!at) return null; return <div ref={box} popover="manual" role="tooltip" className="tip" style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? 'visible' : 'hidden' }}>{at.text}{at.keys && <kbd>{at.keys}</kbd>}</div>;
}
