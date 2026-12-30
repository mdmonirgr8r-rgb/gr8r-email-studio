import type { LegalId } from './legal';
/**
 * First drafts of the legal texts, for the owner and a lawyer to work from. They describe what the software does today, and nothing here is in force.
 * Everything that only the business can decide is marked. A text with such a mark in it cannot be made final in the admin area.
 */
export const OPEN = '[OWNER TO DECIDE';
export const DRAFTS: Partial<Record<LegalId, string>> = {
  terms: `These terms are between you and the company that runs Letterplate. They say what you can expect from us, and what we expect from you.

## Who we are

Letterplate is a product of Gr8r Studio. In this text it is called "Letterplate", "we" or "us". [OWNER TO DECIDE: full legal name, address, country and registration number of the company]

## Your account

- You sign in with your email address, or with Google when that is switched on. The address has to be yours.
- An account is for one person. To work with others, make a team and invite them.
- Keep your way in safe. What happens in your account counts as done by you, so tell us soon when you think that somebody else got in.
- You can delete your account at any time under **Account**. If you pay for a plan, cancel it first. If you own a team, hand it over or delete it first.
- We can suspend an account that breaks these terms. A suspended account opens nothing until it is cleared up, and you can ask us why on the [contact page](/contact).

[OWNER TO DECIDE: the lowest age for an account, and whether it is for companies only or for private persons too]

## What you may send

When you send email from Letterplate, these rules count. The software checks some of them by itself.

- Write only to people who asked for your emails. For each contact we keep where the permission came from and since when.
- Every campaign needs a link to unsubscribe and your postal address.
- Somebody who unsubscribes gets no more campaigns from you. That counts at once.
- A new sender starts with a small number of emails a day. The number grows while people want your emails.
- When too many people mark your emails as spam, or too many addresses do not work, sending stops by itself. Then we look at it together.
- Do not send spam, use bought lists, pretend to be somebody else, spread harmful software or break the law.

When you send through a platform that you connect yourself, such as Mailchimp or Brevo, the rules of that platform count as well.

[OWNER TO DECIDE: other content that is not allowed]

## Your content

What you make stays yours. We store it, show it and send it only to run the product for you.

You are responsible for what you put in. Make sure that you may use the words, pictures, fonts and addresses.

When you share an email with a link, everybody with the link can open it, in the way that you chose. You can add a passcode or an end date, or switch the link off.

You can take your work with you. Every plan can export emails as HTML, plain text and JSON, and contacts as a CSV file.

## The AI assistant

The assistant can write and design, and it can be wrong. Read what it made before you send it, above all prices, dates, names and claims. Your instruction and the content of the email go to an AI provider. The [privacy policy](/privacy) says more.

## Templates and licenses

You can use our templates for your own emails and for the emails of your clients. Templates of other creators come with a license that is shown before you take them. The [template license](/template-license) will say what each license allows. That text is still to be written.

## Payment and cancellation

- Prices are on the [pricing page](/pricing). The payment page of Stripe shows the full amount before you pay.
- A plan is paid in advance and renews by itself until you cancel it.
- You can cancel at any time under **Billing**. That stops the next payment.
- When a plan ends, your account goes on as a Free account. Your emails stay, and features of the paid plan close.
- The [refund policy](/refunds) says when you get money back.

[OWNER TO DECIDE: whether a cancelled plan runs until the end of the time that was paid. This is a setting at Stripe]

[OWNER TO DECIDE: taxes, and how and when you tell people about a new price]

## When something does not work

We work to keep Letterplate running, and the [status page](/status) shows how it is doing. The product can still be down, slow or wrong at times. Email programs also change how they show emails, so test an important email before you send it.

[OWNER TO DECIDE: whether you promise a certain level of service]

## Liability

[OWNER TO DECIDE, with a lawyer: what the company is liable for, up to which amount, and what the law does not let you exclude]

## Changes to these terms

When you sign up, we note the date and the version of the terms that you agreed to.

[OWNER TO DECIDE: how you tell people about new terms, and how many days before they count]

## Law and disputes

[OWNER TO DECIDE, with a lawyer: which law applies, which court decides, and the rights of private persons in their own country]

## How to reach us

Write to us on the [contact page](/contact).`,
  privacy: `This page says which data Letterplate keeps, where it is, how long it stays and who else sees it.

## Who is responsible

[OWNER TO DECIDE: legal name, address and country of the company], called "Letterplate" or "we" here, is responsible for the data of people with an account. For questions, use the [contact page](/contact) and choose "My data and privacy".

[OWNER TO DECIDE: a data protection officer, or a representative in the EU or the UK, if the law asks for one]

If you got an email that somebody made with Letterplate, the sender is responsible for your address. We only store and send for them. Use the unsubscribe link in the email, or write to the sender.

## What we store

### Your account

- Your email address, your name and, if you add one, your picture.
- How you sign in. A password is kept as a hash, which cannot be turned back into the password. The same goes for codes that we send you. With Google we keep the number that Google gives your account.
- When you signed up, when you last signed in, when you agreed to the terms, your plan and which messages you switched off.

### Your work

- Emails with their older versions, templates, brand kits, saved blocks, pictures, folders, comments and your talks with the AI assistant.
- Keys of services that you connect. They are encrypted before they are saved, and they are never shown again.
- A list of what was sent to those services, with the time and the result.
- The addresses that you share an email with or send a test to, and the people in your team.

### The people you write to

- What you import or collect with a form: address, name, company, tags and other fields, and where the permission came from and since when.
- When you send with Letterplate: whether each email was sent, delivered, returned, marked as spam, opened or clicked, and which email program opened it. For this, the email has a very small picture, and its links go through our address first.
- A hash of each address that unsubscribed, so that nobody writes to it again by mistake.

You decide which of this data you collect, and you need the permission of these people. [OWNER TO DECIDE: a data processing agreement that customers can sign]

### Messages, payments and safety

- What you write to support, with your name and address. This also counts for the contact form without an account.
- Payments: amount, currency, date, state and email address. Card numbers go to Stripe. We never see or store them.
- Your IP address is used to count tries at sign in and on open forms. We keep it as a hash, and the counters are cleared every day.
- What our own staff change in the admin area, with the name, the time and the IP address of that staff member.

There is no advertising, no visitor statistics and no tracking by other companies on this website.

## Why we store it

- To run the product: keep your work, send your emails, show results.
- To keep it safe: stop guessing of codes, spam and misuse.
- To help you when you write to us.
- To take payments and keep the records that go with them.

We do not use your data for advertising, and we do not train AI models with it.

[OWNER TO DECIDE, with a lawyer: the legal ground for each of these reasons]

## Companies that process data for us

These two are always in use:

- **Vercel** runs the website and the app. Our server is in Washington, D.C., in the USA. Like every host, Vercel sees your IP address, your browser and the page that you open.
- **Neon** keeps the database, on servers of Amazon Web Services in Virginia, in the USA.

These are used only when the feature is switched on and you use it:

- **Stripe** for payments and for paying creators.
- **Resend** or **Brevo** for the emails of Letterplate itself, such as sign in codes, and **Resend** for campaigns that you send with Letterplate.
- **Google** for signing in with Google. When you use a Google font, your browser and the email program of your reader load it from Google, which then sees their IP address.
- **An AI provider** for the assistant. It gets your instruction, the content of the email you work on and the pictures that you add to a request. [OWNER TO DECIDE: name the provider of the built in assistant]
- **A file store** for pictures, at Vercel or at a service that works like Amazon S3. Until one is connected, pictures are in the database.

Services that you connect yourself, such as Mailchimp, Klaviyo, HubSpot, OpenAI, Anthropic or an AI app, get what you send them. For that, your own contract with them counts.

[OWNER TO DECIDE, with a lawyer: the contracts with these companies, and what covers data that leaves the EU or the UK]

## How long we keep it

- **Your account and your work:** until you delete them.
- **A deleted email:** 30 days in the Trash, then it is gone.
- **Older versions of an email:** the last 60.
- **Being signed in:** 30 days.
- **Sign in codes:** they work for 10 minutes. Used and old codes are removed after a day, when the next code is made.
- **People who did not confirm a sign up form:** 30 days.
- **Technical messages about delivery:** 30 days. The result for each reader stays as long as the campaign.
- **Questions of an AI app that wait for your yes:** 1 day.
- **Messages to support:** they stay when the account is deleted. [OWNER TO DECIDE: after how long they are deleted. Today they have no end date]
- **Payments and orders:** they stay when the account is deleted. [OWNER TO DECIDE: how many years the law asks for]
- **The log of our staff:** it stays, and it holds the address of an account that staff deleted. [OWNER TO DECIDE: for how long]
- **Server logs at Vercel:** [OWNER TO DECIDE: this depends on the plan at Vercel]

## Cookies and browser storage

We use only what the site needs to work. The [cookie policy](/cookies) lists every one.

## Your rights

You can do this yourself, at any time:

- See and change your name, address and picture under **Account**.
- Export your emails as HTML, plain text or JSON, and your contacts as a CSV file.
- Switch off messages from us under **Notifications**.
- Delete your account under **Account**. Your emails, pictures, brand kits, contacts, connections and keys go at once. What stays is listed above.

For anything else, write to us on the [contact page](/contact).

[OWNER TO DECIDE, with a lawyer: the rights that the law gives people, how fast you answer, and where they can complain]

[OWNER TO DECIDE: the lowest age for an account]

## How to reach us

Use the [contact page](/contact) and choose "My data and privacy".`,
  refunds: `This page says when you get money back, how to ask for it and what happens then.

## When you can get your money back

[OWNER TO DECIDE: in which cases you give money back, and up to how many days after the payment]

[OWNER TO DECIDE, with a lawyer: the right of private persons to step back from a purchase, and what that means for something that can be used right away]

## Letterplate Pro

- You can cancel a plan at any time under **Billing**. That stops the next payment. It does not send back what was paid already.
- When we agree to a refund, the whole payment goes back.
- A refund and a cancellation are two things. If you want both, cancel the plan as well.
- When extra emails or extra jobs of the assistant are refunded, those extras go away.

[OWNER TO DECIDE: whether the first payment of a plan can be sent back, and within how many days. The same for a plan that is paid for a year]

## Templates of creators

- Open **Purchases** and choose **Ask for a refund** next to the template. Tell us in a few words what is wrong.
- You can ask once for each purchase. A person reads it, and the answer comes to the same page.
- With a refund, the whole price goes back and your license ends. Emails that you already made from the template stay.
- The money of the creator waits before it is paid out, so that a refund can still come out of it. The software waits 14 days unless we change that number.

[OWNER TO DECIDE: how many days a buyer has to ask. A number up to those 14 days fits the software]

## How to ask for a refund

- For a template, use **Purchases** as described above.
- For a plan or for extras, write to us on the [contact page](/contact) and choose "Plans and payment". Use the address of your account, so that we find the payment.

## How long it takes

As soon as we agree, the refund goes to Stripe, and Stripe sends it to the card or account that you paid with. How long that takes after this depends on your bank.

[OWNER TO DECIDE: within how many days you answer]

## If you ask your bank instead

You can also dispute a payment with your bank. For a template, the share of the creator then waits until the bank decides. If the bank decides for you, the license ends. It is faster for everybody if you write to us first.`,
  cookies: `This page says what Letterplate puts in your browser, and why.

## What a cookie is

A cookie is a small piece of text that a website keeps in your browser. The browser sends it back when you open the next page. That is how a site knows that you are signed in.

## Cookies that the site needs

We set only cookies that the site needs to work. The table below has all of them, with what each one does and how long it stays. There are no cookies for advertising or for statistics.

[OWNER TO DECIDE, with a lawyer: whether you need a cookie banner. Today the site has none, because it sets nothing beyond this list]

## What is kept in your browser

Your browser also keeps some things that are never sent along by themselves: drafts that you make without an account, work that is not saved yet, the last things you copied, light or dark, and how you set up the editor.

Drafts without an account are only in this browser. When you clear it, they are gone.

## Other companies

- When you use a Google font, your browser loads it from Google.
- Signing in with Google and paying at Stripe happen on their own pages. Those pages have their own cookies and their own rules.

## How to delete them

- **Sign out** ends your session.
- In the settings of your browser you can delete the cookies and the storage of this site. You are signed out then, and drafts that are only in this browser are gone.
- If your browser blocks all cookies, you can read this website but not sign in.`,
};
