import { SENDERS } from '@/lib/email/connect';
const FLAT = ['brevo', 'resend', 'mailchimp', 'hubspot', 'sendgrid', 'mailgun', 'openai', 'mcp', 'framer', 'ollama', 'anthropic'], file = (id: string) => `/email/logos/${id}.${['klaviyo', 'instantly'].includes(id) ? 'png' : 'svg'}`;
/** The sign of another service, in one color. */
export const Mono = ({ id, size = 24 }: { id: string; size?: number }) => FLAT.includes(id) ? <span aria-hidden className="inline-block shrink-0 bg-current" style={{ width: size, height: size, mask: `url(${file(id)}) center / contain no-repeat` }} /> : <img src={file(id)} alt="" width={size} height={size} loading="lazy" className="shrink-0 brightness-150 grayscale" />;
/** Where an email goes from here. These are services it connects to, never customers. */
export const PLACES: [string, string][] = [...SENDERS.map((s): [string, string] => [s.id, s.name]), ['figma', 'Figma'], ['framer', 'Framer'], ['mcp', 'MCP']];
/** The numbers beside a piece of code. */
export const Lines = ({ n }: { n: number }) => <span className="nos" aria-hidden>{Array.from({ length: n }, (_, i) => i + 1).join('\n')}</span>;
