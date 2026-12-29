/** What a new password has to be. The form ticks these off while somebody types, and the server asks the same function again, so the two can never disagree. A password that exists already keeps working. */
export const SHORT = 8, LONG = 200;
/** The ones that every list of stolen passwords starts with, as far as they are long enough to pass the first rule. */
const KNOWN = new Set('password passw0rd password1 password12 password123 password1234 12345678 123456789 1234567890 0123456789 87654321 987654321 11111111 00000000 123123123 12341234 qwertyui qwertyuiop qwerty123 qwerty1234 1q2w3e4r 1q2w3e4r5t 1qaz2wsx q1w2e3r4 asdfghjk asdfghjkl zxcvbnm1 iloveyou iloveyou1 sunshine princess football baseball superman starwars whatever trustno1 letmein1 letmein123 welcome1 welcome123 admin123 administrator changeme changeme1 abcd1234 abc12345 abcdefgh computer internet michelle jennifer'.split(' '));
const flat = (s: string) => s.trim().toLowerCase();
/** The parts of an address or a name that would give the password away. Very short ones are in too many words. */
const own = (o: { email?: string; name?: string }) => [flat(o.email ?? '').split('@')[0], flat(o.name ?? ''), flat(o.name ?? '').replace(/\s+/g, '')].filter((x) => x.length >= 4);
export type Rule = { id: 'long' | 'own' | 'known'; text: string; bad: string; ok: boolean };
export function passwordRules(password: string, o: { email?: string; name?: string } = {}): Rule[] {
  const p = flat(password), some = password.length > 0;
  return [
    { id: 'long', text: `${SHORT} characters or more`, bad: password.length > LONG ? `Use at most ${LONG} characters` : `Use at least ${SHORT} characters`, ok: password.length >= SHORT && password.length <= LONG },
    { id: 'own', text: 'Not your name or your address', bad: 'Leave your name and your address out of the password', ok: some && !own(o).some((x) => p.includes(x)) },
    { id: 'known', text: 'Not one that everybody tries first', bad: 'That password is on every list of common passwords. Take another one', ok: some && !KNOWN.has(p) && !/^(.)\1+$/.test(p) },
  ];
}
/** The first thing that is wrong with a password, or nothing. */
export const passwordProblem = (password: string, o: { email?: string; name?: string } = {}) => passwordRules(password, o).find((r) => !r.ok)?.bad ?? '';
