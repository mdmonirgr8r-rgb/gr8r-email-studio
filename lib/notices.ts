/** Emails that a person can turn off. The message in the app comes either way. */
export const MAILS = {
  comments: { name: 'Comments and approvals', note: 'Somebody mentions you, answers you, asks for a review or decides about an email' },
  access: { name: 'Sharing', note: 'Somebody asks for access to an email of yours, or gives you access to theirs' },
  selling: { name: 'Your templates', note: 'A sale, a payout, or something about a template that you sell' },
} as const;
export type MailKind = keyof typeof MAILS;
export const KINDS = Object.keys(MAILS) as [MailKind, ...MailKind[]];
/** These always come, because you asked for them or need them. */
export const ALWAYS = ['Codes to sign in', 'Invitations to a team or an email', 'Answers from support', 'Purchases and refunds'] as const;
