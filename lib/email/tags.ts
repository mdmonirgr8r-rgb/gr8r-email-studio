/** Merge tags are written once as {{first_name|there}} and translated for each platform on the way out. */
export const KNOWN_TAGS = [
  { id: 'first_name', name: 'First name', sample: 'Alex' }, { id: 'last_name', name: 'Last name', sample: 'Morgan' }, { id: 'email', name: 'Email address', sample: 'alex@example.com' }, { id: 'company', name: 'Company', sample: 'Fieldwork' },
  { id: 'unsubscribe_url', name: 'Unsubscribe link', sample: '#' }, { id: 'preferences_url', name: 'Preferences link', sample: '#' }, { id: 'view_url', name: 'View in browser link', sample: '#' }, { id: 'sender_address', name: 'Your postal address', sample: '1 Example Street, Example City' },
] as const;
export type TagId = (typeof KNOWN_TAGS)[number]['id'];
export const TAG = /\{\{\s*([a-z][a-z0-9_.]*)\s*(?:\|([^{}]*))?\}\}/g;
const SAMPLE = new Map<string, string>(KNOWN_TAGS.map((t) => [t.id, t.sample]));
/** Sample values for previews and test sends. Unknown tags stay visible, so nobody misses one that will not be filled. */
/** Stands in for a picture that a merge tag brings. */
export const SAMPLE_PHOTO = '/email/art/cups.jpg';
/** Made up readers for a preview. The second one shows what happens when a list knows nothing but the address. */
export const CONTACTS = [{ id: 'full', name: 'A reader you know', email: 'alex@example.com' }, { id: 'empty', name: 'Only the address is known', email: 'reader@example.com' }, { id: 'long', name: 'A reader with a long name', email: 'maximiliana.featherstonehaugh@example.com' }] as const;
export type ContactId = (typeof CONTACTS)[number]['id'];
const LONG = new Map<string, string>([...SAMPLE, ['first_name', 'Maximiliana'], ['last_name', 'Featherstonehaugh-Montgomery'], ['email', CONTACTS[2].email], ['company', 'The International Association of Independent Studios']]), PERSON = new Set(['first_name', 'last_name', 'company']);
export const fillSamples = (s: string, who: ContactId = 'full') => s.replace(TAG, (all, id: string, fb?: string) => (who === 'empty' && PERSON.has(id) ? (fb ?? '') : who === 'empty' && id === 'email' ? CONTACTS[1].email : (who === 'long' ? LONG : SAMPLE).get(id)) ?? fb ?? all);
/** A whole email with the samples in place, for the small pictures of a design. Only texts change, so the original can be opened from it. */
export const withSamples = <T,>(v: T): T => (typeof v === 'string' ? (v.includes('{{') ? fillSamples(v) : v) : Array.isArray(v) ? v.map(withSamples) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withSamples(x)])) : v) as T;
export const PLATFORMS = ['html', 'mailchimp', 'klaviyo', 'hubspot', 'brevo', 'instantly', 'resend', 'sendgrid', 'customerio', 'mailgun'] as const;
/** Our own sending is not in the list of exports, because its marks mean nothing anywhere else. */
export type Platform = (typeof PLATFORMS)[number] | 'gr8r';
export const PLATFORM_NAMES: Record<Platform, string> = { gr8r: 'Letterplate', html: 'Plain HTML', mailchimp: 'Mailchimp', klaviyo: 'Klaviyo', hubspot: 'HubSpot', brevo: 'Brevo', instantly: 'Instantly', resend: 'Resend', sendgrid: 'SendGrid', customerio: 'Customer.io', mailgun: 'Mailgun' };
type Field = (field: string, fallback: string) => string;
const camel = (s: string) => s.replace(/_(\w)/g, (_, c: string) => c.toUpperCase()), q = (s: string) => s.replace(/['"\\]/g, '');
interface Dialect { field: Field; links: Partial<Record<TagId, string>>; when?: (tag: string, is: string | undefined, inner: string) => string }
const liquid = (name: (t: string) => string) => (t: string, is: string | undefined, x: string) => `<mj-raw>{% if ${name(t)}${is ? ` == "${q(is)}"` : ''} %}</mj-raw>${x}<mj-raw>{% endif %}</mj-raw>`;
const bars = (name: (t: string) => string) => (t: string, is: string | undefined, x: string) => `<mj-raw>{{#${is ? 'equals' : 'if'} ${name(t)}${is ? ` '${q(is)}'` : ''}}}</mj-raw>${x}<mj-raw>{{/${is ? 'equals' : 'if'}}}</mj-raw>`;
const MC: Record<string, string> = { first_name: 'FNAME', last_name: 'LNAME', email: 'EMAIL', company: 'COMPANY' };
const mc = (t: string) => MC[t] ?? t.toUpperCase().slice(0, 10), kl = (t: string) => (/^(first_name|last_name|email)$/.test(t) ? t : `person|lookup:'${t}'`), hs = (t: string) => `contact.${t.replace(/_/g, '')}`, br = (t: string) => (t === 'email' ? 'contact.EMAIL' : `contact.${{ first_name: 'FIRSTNAME', last_name: 'LASTNAME' }[t] ?? t.toUpperCase()}`), cio = (t: string) => `customer.${t}`;
export const DIALECTS: Record<Platform, Dialect> = {
  /* Filled in for each person by lib/server/sending.ts. */
  gr8r: { field: (f, d) => `{{${f}${d ? `|${d}` : ''}}}`, links: { unsubscribe_url: '{{unsubscribe_url}}', preferences_url: '{{preferences_url}}', view_url: '{{view_url}}', sender_address: '{{sender_address}}' }, when: (t, is, x) => `<mj-raw>{{?${t}${is ? `=${encodeURIComponent(is)}` : ''}}}</mj-raw>${x}<mj-raw>{{/?}}</mj-raw>` },
  html: { field: (f, d) => `{{${f}${d ? `|${d}` : ''}}}`, links: {} },
  mailchimp: { field: (f, d) => (d ? `*|IF:${mc(f)}|**|${mc(f)}|**|ELSE:|*${d}*|END:IF|*` : `*|${mc(f)}|*`), links: { unsubscribe_url: '*|UNSUB|*', preferences_url: '*|UPDATE_PROFILE|*', view_url: '*|ARCHIVE|*', sender_address: '*|LIST:ADDRESSLINE|*' }, when: (t, is, x) => `<mj-raw>*|IF:${mc(t)}${is ? `=${is}` : ''}|*</mj-raw>${x}<mj-raw>*|END:IF|*</mj-raw>` },
  klaviyo: { field: (f, d) => `{{ ${kl(f)}${d ? `|default:'${q(d)}'` : ''} }}`, links: { unsubscribe_url: '{% unsubscribe_link %}', preferences_url: '{% manage_preferences_link %}', view_url: '{% web_view_link %}', sender_address: '{{ organization.full_address }}' }, when: liquid(kl) },
  hubspot: { field: (f, d) => `{{ personalization_token("${hs(f)}", "${q(d)}") }}`, links: { unsubscribe_url: '{{ unsubscribe_link }}', preferences_url: '{{ unsubscribe_link }}', view_url: '{{ view_as_page_url }}', sender_address: '{{ site_settings.company_name }}, {{ site_settings.company_street_address_1 }}, {{ site_settings.company_city }}, {{ site_settings.company_state }}' }, when: liquid(hs) },
  brevo: { field: (f, d) => `{{ ${br(f)}${d ? `|default:"${q(d)}"` : ''} }}`, links: { unsubscribe_url: '{{ unsubscribe }}', preferences_url: '{{ update_profile }}', view_url: '{{ mirror }}' }, when: liquid(br) },
  instantly: { field: (f, d) => `{{${camel(f)}${d ? ` | ${q(d)}` : ''}}}`, links: {} },
  resend: { field: (f, d) => `{{{contact.${f}${d ? `|${d}` : ''}}}}`, links: { unsubscribe_url: '{{{RESEND_UNSUBSCRIBE_URL}}}', preferences_url: '{{{RESEND_UNSUBSCRIBE_URL}}}' } },
  sendgrid: { field: (f, d) => (d ? `{{insert ${f} 'default=${q(d)}'}}` : `{{${f}}}`), links: { unsubscribe_url: '{{{unsubscribe}}}', preferences_url: '{{{unsubscribe_preferences}}}', view_url: '{{{weblink}}}' }, when: bars((t) => t) },
  customerio: { field: (f, d) => `{{ ${cio(f)}${d ? ` | default: "${q(d)}"` : ''} }}`, links: { unsubscribe_url: '{% unsubscribe_url %}', preferences_url: '{% manage_subscription_preferences_url %}', view_url: '{% view_in_browser_url %}' }, when: liquid(cio) },
  mailgun: { field: (f) => (f === 'first_name' ? '%recipient_fname%' : f === 'last_name' ? '%recipient_lname%' : f === 'email' ? '%recipient_email%' : `%recipient.${f}%`), links: { unsubscribe_url: '%mailing_list_unsubscribe_url%', preferences_url: '%mailing_list_unsubscribe_url%' } },
};
const LINKS = new Set(['unsubscribe_url', 'preferences_url', 'view_url', 'sender_address']);
export interface Translated { text: string; missing: string[] }
/** Translates tags in finished HTML or text. Tags a platform has no answer for are reported instead of guessed. */
export function translate(text: string, p: Platform): Translated {
  const d = DIALECTS[p], missing = new Set<string>(); if (p === 'html') return { text, missing: [] };
  return { text: text.replace(TAG, (all, id: string, fb = '') => { if (LINKS.has(id)) { const v = d.links[id as TagId]; if (v) return v; missing.add(id); return fb || all; } return d.field(id, fb.trim()); }), missing: [...missing] };
}
