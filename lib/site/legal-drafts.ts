import type { LegalId } from './legal';
/**
 * Full drafts of the legal texts, for the owner and a lawyer to check. They describe what the software does today, and nothing here is in force.
 * What only the business knows is marked: its legal name and address, the law that applies. A text with such a mark in it cannot be made final in the admin area.
 * The numbers in PROPOSED are suggestions. They are in the texts as they stand, and the owner has to confirm each one.
 */
export const OPEN = '[OWNER TO DECIDE';
export const PROPOSED: readonly (readonly [LegalId, string])[] = [
  ['terms', 'An account is for people of 16 years and older.'], ['terms', 'New terms and new prices are announced 30 days before they count.'], ['terms', 'A cancelled plan runs until the end of the time that was paid.'], ['terms', 'Liability is limited to what was paid in the 12 months before.'],
  ['privacy', 'Questions about personal data are answered within one month.'], ['privacy', 'People hear of a data breach that puts them at risk without delay, and customers within 72 hours.'],
  ['refunds', 'The first payment of a plan can be sent back within 14 days.'], ['refunds', 'A buyer can ask for a refund of a template within 14 days.'], ['refunds', 'Refund requests are answered within 5 working days.'], ['creators', 'Creators hear of a change of the agreement or their share 30 days before.'],
];
const COMPANY = `${OPEN}: full legal name, address, country and registration number of the company]`, LAW = `${OPEN}, with a lawyer: which law applies and which court decides]`;
export const DRAFTS: Record<LegalId, string> = {
  terms: `These terms are the agreement between you and the company that runs Letterplate. They say what you can expect from us, and what we expect from you. By making an account, or by using Letterplate without one, you agree to them.

## Who we are

Letterplate is a product of Gr8r Studio. In this text it is called "Letterplate", "we" or "us". "You" is the person who uses it and, if you use it for a company, that company as well. You then confirm that you may agree to these terms in its name.

${COMPANY}

## What Letterplate does

Letterplate is a tool to design emails. You start from a template or a blank page, change it in the editor, check it for phones and mail apps, and export it as HTML or send it. It also keeps brand kits, pictures, contacts and reports, and it can connect to other services that you use.

Some parts belong to a paid plan. Some parts are switched off until everything around them is ready. The [pricing page](/pricing) shows what each plan has today.

## Your account

- You need to be at least 16 years old. If the law of your country asks for a higher age to agree to a contract like this, that age counts.
- You sign in with a password, with a code that we send you, or with Google when that is switched on. The email address has to be yours, and what you tell us about yourself has to be true.
- An account is for one person. To work with others, make a team and invite them.
- Keep your password and your codes to yourself. What happens in your account counts as done by you, so tell us soon when you think that somebody else got in. **Account** has a button that signs out every device.
- You can work without an account too. Your drafts are then only in your browser, and we cannot bring them back when it is cleared.

## Teams

- The owner of a team decides who is in it and what each person may do.
- Emails, brand kits and contacts that are made in a team belong to the team. When somebody leaves, that work stays.
- The owner pays for the plan of the team and answers for how the team uses Letterplate.
- A team needs an owner. If you own one and want to leave, hand it over or delete it first.

## What you may send

When you send email with Letterplate, these rules count. The software checks some of them by itself.

- Write only to people who asked for your emails. For each contact we keep where the permission came from and since when.
- Say who you are. The sender has to be you or a brand that you may speak for, and the subject may not mislead.
- Every campaign needs a link to unsubscribe and your postal address.
- Somebody who unsubscribes gets no more campaigns from you. That counts at once.
- A new sender starts with a small number of emails a day. The number grows while people want your emails.
- When too many people mark your emails as spam, or too many addresses do not work, sending stops by itself. Then we look at it together.

When you send through a platform that you connect yourself, such as Mailchimp or Brevo, the rules of that platform count as well.

## What is not allowed

Do not use Letterplate for any of these:

- Spam, bought or rented lists, and addresses that were collected from websites.
- Fraud, phishing, false invoices, or emails that pretend to come from somebody else.
- Harmful software, or links that lead to it.
- Content that breaks the law, calls for violence or hatred, harasses people, or shows sexual content with minors.
- The sale of things that are illegal where you or your readers live.
- Words, pictures, fonts or logos that you may not use.
- Attempts to get into accounts or systems that are not yours, to get around the limits of a plan, or to slow the service down for others.
- Copying Letterplate itself, or using it to build a product that competes with it.

If you see something like this in an email that was made with Letterplate, tell us on the [contact page](/contact).

## Your content

What you make stays yours. You give us only the permission that we need to run the product: to store your content, show it, change its format and send it where you tell us to. That permission ends when you delete the content, except for copies that others have already received from you.

You are responsible for what you put in. Make sure that you may use the words, pictures, fonts and addresses.

When you share an email with a link, everybody with the link can open it, in the way that you chose. You can add a passcode or an end date, or switch the link off.

You can take your work with you. Every plan can export emails as HTML, plain text and JSON, and contacts as a CSV file.

## The people in your contact list

For the addresses that you import, collect with a form or write to, you decide why and how they are used. We only work with them for you. For this data we agree to the following:

- We use it only to do what you ask for in Letterplate, and not for our own purposes.
- The people who work for us and can see it have to keep it to themselves.
- We protect it as the [privacy policy](/privacy) describes, and we use only the companies that are listed there. If we add one that handles this data, we tell you before, and you can object.
- When one of these people asks for their data, wants it corrected or deleted, you can do that in **Audience**. If you need help, we help you.
- If this data is lost or gets into the wrong hands, we tell you within 72 hours after we find out.
- When you delete the data or your account, we delete it. What stays, and why, is in the privacy policy.

You confirm that you may give us this data, and that you told these people about it as the law asks.

## The AI assistant

The assistant can write and design, and it can be wrong. Read what it made before you send it, above all prices, dates, names and claims. What you do with the result is your decision.

Your instruction and the content of the email go to an AI provider. Do not type in things that must stay secret. As far as the law allows it, what the assistant makes for you is yours. Other people can get a similar result from a similar instruction. The [privacy policy](/privacy) says more.

## Templates and licenses

You can use our templates for your own emails and for the emails of your clients. Templates of other creators come with a license that is shown before you take them. The [template license](/template-license) says what each license allows. If you want to offer templates yourself, the [creator agreement](/creator-agreement) counts as well.

## Other services

You can connect platforms, AI providers and AI apps of other companies. You need your own account there, and your contract with them counts for what they do. You can end a connection at any time under **Integrations**. We are not responsible for their service, their prices or their rules.

## Payment and cancellation

- Prices are on the [pricing page](/pricing). The payment page of Stripe shows the full amount before you pay.
- A plan is paid in advance and renews by itself until you cancel it.
- You can cancel at any time under **Billing**. The plan then runs until the end of the time that you paid for, and nothing more is charged.
- After that your account goes on as a Free account. Your emails stay, and features of the paid plan close.
- If a payment does not work, Stripe tries it again. If it still does not work, the paid plan ends.
- When a price goes up, we tell you at least 30 days before your next payment. You can cancel before it counts.
- The [refund policy](/refunds) says when you get money back.

## When something does not work

We work to keep Letterplate running, and the [status page](/status) shows how it is doing. The product can still be down, slow or wrong at times, and we do not promise that it is always available. Email programs also change how they show emails, so test an important email before you send it, and keep a copy of what you cannot lose.

We can change, add and remove features. If we take away something important that you pay for, we tell you before, and you can cancel and get back the part of the price for the time that is left.

## Suspension and the end of an account

- You can delete your account at any time under **Account**. If you pay for a plan, cancel it first.
- We can suspend an account that breaks these terms, puts other people at risk, or is used by somebody who should not have it. When we can, we tell you first and give you time to put it right.
- A suspended account opens nothing until it is cleared up. You can ask us why on the [contact page](/contact), and a person will look at it.
- If we end your account for a reason that is not your fault, you get back the part of the price for the time that is left.
- What the law asks us to keep, and the parts of these terms about content, liability and disputes, stay in force after the end.

## Liability

We are fully liable where the law does not let us limit it. That includes harm to life, body or health, harm that we cause on purpose or by gross carelessness, and rights that private persons always have.

For everything else, we are not liable for lost profit, lost sales, lost data that you could have kept a copy of, or harm that nobody could expect. The most that we pay for one or more claims together is what you paid us in the 12 months before the harm.

If somebody makes a claim against us because of what you sent, uploaded or sold with Letterplate, and you broke these terms or the law, you take over the costs that come from it.

${OPEN}, with a lawyer: whether these limits hold in your country, for companies and for private persons]

## Changes to these terms

We can change these terms, for example when the product or the law changes. We tell you by email or in the app at least 30 days before a change that matters to you. If you do not agree, you can delete your account before that day. If you keep using Letterplate after it, the new terms count.

When you sign up, we note the date and the version of the terms that you agreed to.

## Law and disputes

If something goes wrong, write to us first. Most things can be settled that way.

${LAW}

If you use Letterplate as a private person, you also keep the protection that the law of your own country gives you.

If one part of these terms does not hold, the rest stays in force. If we do not act on a breach once, we can still act on it later.

## How to reach us

Write to us on the [contact page](/contact).`,
  privacy: `This page says which data Letterplate keeps, where it is, how long it stays and who else sees it. It counts for the website, the app and the emails that we send ourselves.

## Who is responsible

Letterplate, called "we" here, is responsible for the data of people who visit this website or have an account. For questions, use the [contact page](/contact) and choose "My data and privacy".

${COMPANY}

${OPEN}: a data protection officer, or a representative in the EU or the UK, if the law asks for one]

If you got an email that somebody made with Letterplate, the sender is responsible for your address. We only store and send for them. Use the unsubscribe link in the email, or write to the sender.

## What we store

### Your account

- Your email address, your name and, if you add one, your picture.
- How you sign in. A password is kept as a hash, which cannot be turned back into the password. The same goes for codes that we send you. With Google we keep the number that Google gives your account.
- When you signed up, when you last signed in, when you agreed to the terms, your plan and which messages you switched off.

### What you tell us at the start

After you sign up we ask what you do, how many people work on your emails, the name of your company or project, what you send first and where you send from. You can leave out every question. The answers choose the designs that you see first, put your name on them and set the platform for your exports. You can change them at any time under **Account**.

If you type in the address of your website, our server opens that public page once and reads its logo, colors and fonts. We keep what we found in your brand kit, and nothing else from the page.

### Your work

- Emails with their older versions, templates, brand kits, saved blocks, pictures, folders, comments and your talks with the AI assistant.
- Keys of services that you connect. They are encrypted before they are saved, and they are never shown again.
- A list of what was sent to those services, with the time and the result.
- The addresses that you share an email with or send a test to, and the people in your team.

### The people you write to

- What you import or collect with a form: address, name, company, tags and other fields, and where the permission came from and since when.
- When you send with Letterplate: whether each email was sent, delivered, returned, marked as spam, opened or clicked, and which email program opened it. For this, the email has a very small picture, and its links go through our address first.
- A hash of each address that unsubscribed, so that nobody writes to it again by mistake.

You decide which of this data you collect, and you need the permission of these people. The [terms](/terms) say how we handle this data for you.

### Messages, payments and safety

- What you write to support, with your name and address. This also counts for the contact form without an account.
- Payments: amount, currency, date, state and email address. Card numbers go to Stripe. We never see or store them.
- If you sell templates: your creator page, what was sold and paid out, and the number of your account at Stripe. Your bank details are only at Stripe.
- Your IP address is used to count tries at sign in and on open forms. We keep it as a hash, and the counters are cleared every day.
- What our own staff change in the admin area, with the name, the time and the IP address of that staff member.

There is no advertising, no visitor statistics and no tracking by other companies on this website.

## Why we store it

- **To run the product.** Keep your work, send your emails and show results. We need this to do what we agreed with you.
- **To keep it safe.** Stop guessing of codes, spam and misuse. You and we both have an interest in that.
- **To help you.** Read and answer what you write to us, because you asked us to.
- **To take payments** and to keep the records that go with them, because the law asks for it.
- **To set things up for you.** Use your answers from the start, because you chose to give them.

We do not use your data for advertising, we do not sell it, and we do not train AI models with it. No decision that has legal effects for you is made by software alone.

${OPEN}, with a lawyer: the legal ground for each of these reasons in your country]

## Companies that process data for us

These two are always in use:

- **Vercel** runs the website and the app. Our server is in Washington, D.C., in the USA. Like every host, Vercel sees your IP address, your browser and the page that you open.
- **Neon** keeps the database, on servers of Amazon Web Services in Virginia, in the USA.

These are used only when the feature is switched on and you use it:

- **Stripe** for payments and for paying creators.
- **Resend** or **Brevo** for the emails of Letterplate itself, such as sign in codes, and **Resend** for campaigns that you send with Letterplate.
- **Google** for signing in with Google. When you use a Google font, your browser and the email program of your reader load it from Google, which then sees their IP address.
- **An AI provider** for the assistant. It gets your instruction, the content of the email you work on and the pictures that you add to a request. ${OPEN}: name the provider of the built in assistant before it is switched on]
- **A file store** for pictures, at Vercel or at a service that works like Amazon S3. Until one is connected, pictures are in the database.

Services that you connect yourself, such as Mailchimp, Klaviyo, HubSpot, OpenAI, Anthropic or an AI app, get what you send them. For that, your own contract with them counts.

We also give data to authorities when the law forces us to, and only what the law asks for. If Letterplate is sold or joined with another company, your data goes along under this policy, and we tell you before.

## Data in other countries

Our servers are in the USA. If you live somewhere else, your data is sent there. The law in the USA can protect it differently from the law at home.

${OPEN}, with a lawyer: the contracts with these companies, and what covers data that leaves the EU or the UK]

## How we protect it

- Every connection to the site and the app is encrypted.
- Passwords and codes are kept as hashes. Keys of connected services are encrypted.
- In a team, each role sees and changes only what it needs.
- Our staff need a second step to sign in, and what they change is logged. They open your email only when you send it along with a message to support.
- If somebody gets in who should not, and that puts you at risk, we tell you without delay what happened and what you can do.

No system is perfectly safe. Use a password that you use nowhere else.

## How long we keep it

- **Your account and your work:** until you delete them.
- **A deleted email:** 30 days in the Trash, then it is gone.
- **Older versions of an email:** the last 60.
- **Being signed in:** 30 days.
- **Sign in codes:** they work for 10 minutes. Used and old codes are removed after a day, when the next code is made.
- **People who did not confirm a sign up form:** 30 days.
- **Technical messages about delivery:** 30 days. The result for each reader stays as long as the campaign.
- **Questions of an AI app that wait for your yes:** 1 day.
- **Messages to support:** they stay when the account is deleted, so that we can still follow what was agreed. You can ask us to delete them.
- **Payments and orders:** they stay when the account is deleted, for as long as tax law asks us to keep them.
- **The log of our staff:** it stays for as long as we need it to show who changed what. It holds the address of an account that staff deleted.
- **Server logs at Vercel:** a short time that Vercel sets for our plan with them.

## Cookies and browser storage

We use only what the site needs to work. The [cookie policy](/cookies) lists every one.

## Your rights

You can do this yourself, at any time:

- See and change your name, address, picture and first answers under **Account**.
- Export your emails as HTML, plain text or JSON, and your contacts as a CSV file.
- Switch off messages from us under **Notifications**.
- Delete your account under **Account**. Your emails, pictures, brand kits, contacts, connections and keys go at once. What stays is listed above.

In many countries the law also gives you the right to get a copy of all data about you, to have it corrected or deleted, to limit or object to how it is used, to take it to another service, and to take back a permission. Write to us on the [contact page](/contact) and we answer within one month. It costs nothing. We may ask you to write from the address of your account, so that nobody else gets your data.

If you are not happy with our answer, you can complain to the office for data protection in your country.

## Children

Letterplate is not for people under 16. We do not knowingly keep data about them. If you think that a child has an account, tell us and we delete it.

## Changes to this policy

When we store something new or use another company, we change this page. If a change matters to you, we tell you by email or in the app before it counts.

## How to reach us

Use the [contact page](/contact) and choose "My data and privacy".`,
  refunds: `This page says when you get money back, how to ask for it and what happens then.

## When you can get your money back

- The first payment of a plan, within 14 days after you paid, if it is not what you expected.
- A template, within 14 days after you bought it, if one of the reasons below fits.
- A payment that was charged twice, or after you had cancelled. There is no time limit for that.
- When we take away something important that you paid for, or end your account for a reason that is not your fault. You then get the part for the time that is left.

If you buy as a private person, the law of your country can give you more rights than this page. Those rights always count. In the EU, for example, you can step back from many purchases on the internet within 14 days.

${OPEN}, with a lawyer: the right of private persons to step back from a purchase of something that can be used right away]

## Letterplate Pro and team plans

- You can cancel a plan at any time under **Billing**. It runs until the end of the time that you paid for, and nothing more is charged.
- Cancelling does not send back what was paid already. If you want your first payment back, ask for it within 14 days. That also counts for a plan that is paid for a whole year.
- Later payments are not sent back, unless something on our side went wrong.
- When we agree to a refund, the whole payment goes back.
- A refund and a cancellation are two things. If you want both, cancel the plan as well.

## Extra emails and extra jobs

Extras can be sent back within 14 days as long as you have not used any of them. When they are refunded, those extras go away.

## Templates of creators

You can get your money back when a template

- does not work, and the creator does not repair it,
- is clearly different from what its page shows,
- copies the work of somebody else, or
- was bought twice by mistake.

This is how it goes:

- Open **Purchases** and choose **Ask for a refund** next to the template. Tell us in a few words what is wrong.
- You can ask once for each purchase. A person reads it, and the answer comes to the same page.
- With a refund, the whole price goes back and your license ends. Emails that you already made from the template stay.
- The money of the creator waits before it is paid out, so that a refund can still come out of it.

## How to ask for a refund

- For a template, use **Purchases** as described above.
- For a plan or for extras, write to us on the [contact page](/contact) and choose "Plans and payment". Use the address of your account, so that we find the payment. You do not have to give a reason for the first payment of a plan.

## How long it takes

We answer within 5 working days. As soon as we agree, the refund goes to Stripe, and Stripe sends it to the card or account that you paid with. How long that takes after this depends on your bank.

## When we say no

We can refuse when the time is over, when a template was used in many emails before the request, or when the same person asks for refunds again and again. We always tell you why. If you think that we are wrong, answer the message, and somebody else looks at it again.

## If you ask your bank instead

You can also dispute a payment with your bank. For a template, the share of the creator then waits until the bank decides. If the bank decides for you, the license ends. It is faster for everybody if you write to us first.`,
  cookies: `This page says what Letterplate puts in your browser, and why. The short version: only what the site needs to work.

## What a cookie is

A cookie is a small piece of text that a website keeps in your browser. The browser sends it back when you open the next page. That is how a site knows that you are signed in. Browsers also have a storage of their own, which stays on your device and is not sent along.

## Cookies that the site needs

We set only cookies that the site needs to work. The table below has all of them, with what each one does and how long it stays. There are no cookies for advertising or for statistics, so there is nothing to agree to and no banner to click away.

${OPEN}, with a lawyer: whether the law where you sell asks for a banner even so]

## What is kept in your browser

Your browser also keeps some things that are never sent along by themselves: drafts that you make without an account, work that is not saved yet, the last things you copied, light or dark, and how you set up the editor.

Drafts without an account are only in this browser. When you clear it, they are gone.

## Other companies

- When you use a Google font, your browser loads it from Google.
- Signing in with Google and paying at Stripe happen on their own pages. Those pages have their own cookies and their own rules.
- We do not load buttons of social networks, videos of other sites or chat windows that could follow you.

## How to delete them

- **Sign out** ends your session.
- In the settings of your browser you can delete the cookies and the storage of this site. You are signed out then, and drafts that are only in this browser are gone.
- If your browser blocks all cookies, you can read this website but not sign in.

## When this changes

If the site ever needs a cookie that is not in the table, we add it here first. If it is one that you can say no to, we ask you before it is set.`,
  license: `This license says what you may do with a template that you take from Letterplate. It counts for our own templates and for templates of other creators. You accept it when you use, take or buy a template.

## The short version

You may use a template for your own emails and for the emails of your clients, as often as you like. You may not pass on or sell the design itself, unless you have the Extended license and it is part of something bigger.

## What you may do with a template

- Use it in as many emails and campaigns as you want, with no end date.
- Change everything: words, colors, fonts, pictures, sections and order.
- Use it for your own brand, and for the brands of your clients.
- Export the finished email and send it with any platform.
- Let the people in your team work on the emails that you made from it.
- Take new versions of a template for free after you got it once.

## What you may not do

- Sell, rent out, give away or publish the template as a template, changed or not.
- Offer it in a marketplace, a library, a theme shop or a tool that makes emails for others.
- Say that the original design is yours, or register it as a trademark.
- Take out single pictures, icons or fonts and use them somewhere else.
- Use it for anything that the [terms](/terms) do not allow, such as spam or fraud.

The finished email is yours. You do not have to name Letterplate or the creator in it.

## Standard license

Every template of Letterplate has this license, and most templates of creators do too. It is for your own brand and for the emails of your clients. You may hand a finished email to a client, also as a file. The client can then use and change that email for their own brand. Selling the design itself is not included.

## Extended license

It allows everything that the Standard license does. On top of that, an email that you made from the template can be part of a product that you sell, such as a course, a client kit or a finished shop. The product has to be more than the template: people have to buy it for something that you added. Selling the bare template, or a pack of templates, is not included here either.

The page of each template shows which license it has. The license that was shown when you took it is the one that counts for you.

## Templates of the Pro plan

Some of our own templates belong to the Pro plan. You need the plan to open them. Emails that you made from them while you had it stay yours, and you can keep using them after the plan ends.

## Pictures and fonts

- Pictures in our templates may be used as part of an email that you made from the template. Most of them are only there to show the idea, so put in your own.
- Fonts have a license of their own. The fonts in the editor are system fonts, or free fonts from Google that may be used in emails.
- Names, prices, quotes and addresses in a template are samples. Replace them before you send. An email must not show an invented review as if it were real.

## When a license ends

- When you get your money back, the license ends. Emails that you already made from the template stay.
- When you break this license, it ends after we told you and you did not put it right within 14 days.
- When a creator takes a template out of the marketplace, your license stays. You keep the template.
- When a template turns out to copy somebody else, we take it down and tell you. You get your money back if you paid for it, and we may have to ask you to stop using the part that was copied.

## No promise about results

We check templates for phones, for the common mail apps and for readability. We cannot promise that an email looks the same in every program, or how many people will open it. Test it before you send it. The part about liability in the [terms](/terms) counts here too.

## Questions

Not sure whether your plan fits? Ask us on the [contact page](/contact) before you start, and tell us what you want to build.`,
  creators: `This agreement is for people who offer their own templates in the marketplace of Letterplate. It counts together with the [terms](/terms). The [rules for creators](/sell/rules) say in detail what the checks look at.

## Who can sell

- You have an account, you are old enough to run a business where you live, and what you tell us about yourself is true.
- To offer paid templates, you need an account of your own at Stripe. Stripe checks who you are and pays you.
- When we ask creators to apply first, a person reads your application. We can say no, and you can apply again.
- You work for yourself. This agreement does not make you an employee, an agent or a partner of Letterplate.

## What you confirm about your work

With each template that you send in, you confirm that

- the design is your own work, or you have the right to sell it,
- the pictures, icons and fonts in it may be sold as part of a template,
- it has no names, logos or products of other companies,
- it has no invented reviews and no made up numbers, and sample text is easy to recognise,
- you say so when it was made with AI, and
- nobody else has the only right to sell it.

If one of these points is wrong and somebody makes a claim because of it, you take over the costs that come from it.

## What we may do with it

The design stays yours. You allow us, everywhere and for as long as it is in the marketplace, to

- store it, show it and make pictures of it,
- replace your own links, addresses, phone numbers and sender in the copy that buyers get,
- offer it to buyers under the [license](/template-license) that you chose, and
- show it on our website, in our emails and on our pages in social networks to make it known, with your name next to it.

You can offer the same template in other places too. You do not have to sell it only here.

## Checks and review

- Every template and every new version goes through automatic checks and is then looked at by a person.
- You get a yes, or a list of what to change. You can answer the reviewer and send it again.
- You can send in 5 times in 24 hours.
- A yes means that the template fits our rules. You stay responsible for what is in it.

## Prices and licenses

You choose the category, the license and the price. A template is free or costs at least the lowest price on the page [Sell your templates](/sell). You can change the price later. People who bought it before pay nothing more.

## Your share and when it is paid

- You get the share of each sale that is shown on the page [Sell your templates](/sell). Today that is 80 percent of the price that the buyer paid, without taxes.
- A sale waits 14 days before it can be paid out, so that a refund can still come out of it.
- After that, the money goes to your account at Stripe. **Earnings** shows what was sold, what was refunded, what waits and what was paid.
- Fees that Stripe or your bank take for your own account are yours to pay.
- If we ever lower your share, we tell you 30 days before. Sales from before that day keep the old share.

## Refunds and disputes

- The [refund policy](/refunds) says when a buyer gets money back. We decide, and we ask you first when the reason is something that you can repair.
- When a buyer gets the money back, your share of that sale goes back too. If it was already paid out, it comes off your next payment.
- When a buyer disputes the payment with a bank, your share waits until the bank decides.

## Support and new versions

- Answer questions of buyers about your template within a reasonable time.
- Repair faults that you hear of. A new version goes through the same checks, and people who have the template get it for free.
- Data of buyers that you see here may only be used to help them. Do not write to them with advertising.

## Taxes

You are responsible for the taxes on what you earn, and for registering your business if your country asks for it. Stripe or we can ask you for a tax number or a form, and we cannot pay you before we have it.

${OPEN}, with a tax adviser: who is the seller towards the buyer, and who collects sales tax or VAT]

## Taking a template down

- You can take a template out of the marketplace at any time. People who have it keep it.
- We can take it down when it breaks these rules, when it stops working, or when somebody shows us that it copies their work. We tell you why, and you can answer.
- If you think that a template here copies your work, use **Report** on its page, or write to us on the [contact page](/contact) with a link to your original.

## Ending the agreement

- You can ask us at any time to close your creator page. Your templates then leave the marketplace, and money that you already earned is still paid out after the waiting time.
- We can end this agreement with 30 days notice, or at once when somebody breaks it badly, for example with stolen work or false sales.
- If money came from false sales or from work that was not yours, we can keep it and give it back to the buyers.
- Licenses that buyers already have stay in force.

## Changes to this agreement

We tell you by email or in the app 30 days before a change counts. If you do not agree, ask us to close your creator page before that day.

## Liability and law

The parts of the [terms](/terms) about liability, law and disputes count here too. We do not promise a number of sales, or a certain place in the marketplace.`,
};
