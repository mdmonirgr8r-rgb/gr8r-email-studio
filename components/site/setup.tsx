'use client';
import { useState } from 'react';
import { I } from '../ui';
import { Edge } from './edge';
/** How another AI app gets connected: the steps on the left, and what has to be pasted on the right. The same words stand in the app under Integrations. */
const json = (o: object) => JSON.stringify(o, null, 2);
export const setups = (url: string): [name: string, steps: string[], file: string, code: string][] => [
  ['Claude', ['Open Settings, Connectors, Add custom connector.', 'Paste the address.', 'Sign in here when Claude asks.'], 'Address', url],
  ['ChatGPT', ['Open Settings, Apps and Connectors, and turn on Developer mode.', 'Create a connector with the address.', 'Choose OAuth and sign in here.'], 'Address', url],
  ['Claude Code', ['Run the command.', 'Type /mcp and sign in here.'], 'Terminal', `claude mcp add --transport http gr8r-email ${url}`],
  ['Cursor', ['Add this to .cursor/mcp.json.', 'Cursor opens the sign in page on first use.'], '.cursor/mcp.json', json({ mcpServers: { 'gr8r-email': { url } } })],
  ['VS Code', ['Add this to .vscode/mcp.json.', 'VS Code opens the sign in page on first use.'], '.vscode/mcp.json', json({ servers: { 'gr8r-email': { type: 'http', url } } })],
  ['Other', ['Use the address in any app that speaks MCP over HTTP.', 'Sign in with OAuth.'], 'Address', url],
];
export function Setup({ url }: { url: string }) {
  const [at, setAt] = useState(0), [done, setDone] = useState(false), all = setups(url), [name, steps, file, code] = all[at];
  return <div className="rail grid border-t border-line lg:grid-cols-[2fr_6fr]"><ul aria-label="Apps" className="tour-list border-line max-lg:flex max-lg:overflow-x-auto max-lg:border-b lg:border-r">{all.map(([n], i) => <li key={n} className={`max-lg:shrink-0 ${i ? 'border-line max-lg:border-l lg:border-t' : ''}`}><button aria-pressed={at === i} onClick={() => { setAt(i); setDone(false); }} className={`row flex min-h-16 w-full items-center px-[var(--gut)] text-left text-[17px] font-medium tracking-[-0.015em] whitespace-nowrap ${at === i ? 'text-ink' : 'text-muted hover:text-ink'}`}>{n}</button></li>)}</ul>
    <div className="dots grid min-w-0 content-center gap-8 px-[var(--gut)] py-12 lg:grid-cols-[2fr_3fr] lg:items-center"><ol className="grid gap-4">{steps.map((s, i) => <li key={s} className="flex gap-4 text-[15px] leading-6"><span className="site-size pt-0.5 text-accent-deep">{i + 1}</span>{s}</li>)}</ol>
      <Edge className="min-w-0"><div className="win"><div className="win-bar justify-between"><b className="!ml-0">{file}</b><button type="button" className="ml-auto inline-flex h-8 items-center gap-2 px-2 text-sm text-soft hover:text-ink" onClick={() => navigator.clipboard.writeText(code).then(() => setDone(true), () => setDone(false))}><I n={done ? 'check' : 'copy'} size={14} />{done ? 'Copied' : 'Copy'}</button></div><pre className="site-code min-h-[210px] !whitespace-pre-wrap [overflow-wrap:anywhere]" tabIndex={0} role="group" aria-label={`For ${name}`}><code className="!block">{code}</code></pre></div></Edge></div></div>;
}
