/** Guides that come with the website. What staff publish in the admin area stands before them. */
export interface Guide { slug: string; topic: 'How it looks' | 'What it says' | 'How it arrives'; title: string; summary: string; /** A picture of the website, or a template. */ art: { pic: string } | { id: string }; body: string; /** Pages that go on from here. */ more: [string, string, string, string] }
export const GUIDES: Guide[] = [
  { slug: 'why-emails-break-in-outlook', topic: 'How it looks', title: 'Why emails break in Outlook', summary: 'One version of Outlook draws your email with the engine of a word processor. Here is what goes missing, and what to do about it.', art: { pic: 'client-outlook' }, more: ['/compatibility', '/features/preview', '/features/export', '/blog/dark-mode-in-three-kinds'], body: `You send a test to yourself and it looks right. A client opens the same email in Outlook, and the round button is a square, the gap between two pictures is gone, and the headline is in Times New Roman.

Nothing is wrong with your file. Classic Outlook for Windows does not use a browser to draw an email. It uses Word. Word is good at letters and knows very little about modern layout.

## What it leaves out

- Round corners and shadows
- Gradients
- Fonts that come from the web
- Sizes that you set only for phones
- Space around a picture, when it was made with a margin
- Everything after the first picture of a GIF, in older versions

## What it keeps

Tables, solid colors, borders, padding inside a table cell, and pictures with a fixed width. That is enough for a good email. It is the reason why the code of an email looks as if it came from 1999.

## How to design for it

Start with a layout that still makes sense without the extras. Put the button on a solid color. Choose a second font on purpose, because many people will see that one. Give every picture a width in pixels.

Then look at it once with square corners and no shadows. If that version is fine, you are done. If it falls apart, the design was held together by decoration.

## There are two Outlooks

The new Outlook for Windows and Outlook on the web draw emails like a browser. They still skip web fonts and gradients, but round corners and shadows are back. Many companies stay with the classic one for years, so check both.

The [table of mail apps](/compatibility) shows line by line who draws what.` },
  { slug: 'dark-mode-in-three-kinds', topic: 'How it looks', title: 'Dark mode comes in three kinds', summary: 'Some apps ask you, some leave you alone, and some repaint your email without a word.', art: { id: 'webinar-invitation' }, more: ['/features/preview', '/compatibility', '/blog/why-emails-break-in-outlook', '/features/editor'], body: `Dark mode in email is not one thing. The same newsletter can look three ways on three phones, and only one of them is yours to decide.

## Apps that ask you

Apple Mail reads the dark colors that you put into the email and uses them. If there are none, it leaves a designed email alone in most cases.

## Apps that change nothing

Gmail in a browser turns its own frame dark and leaves your email as it is. A white email stays white in the middle of a black screen.

## Apps that repaint

The Gmail app on a phone and some versions of Outlook change light backgrounds to dark ones and dark text to light text by themselves. You cannot switch that off. You can only make sure that the result is readable.

## What helps

- Give your logo a small light edge, or use a version that works on both. A black logo with a clear background disappears.
- Avoid pure black on pure white. A very dark gray turns into something softer.
- Do not put text in a picture that has a white background. It becomes a white box.
- Strong colors survive best. An orange section stays orange almost everywhere.

## How to look at it

The preview shows the email with your own dark colors, and it copies the way the Gmail app and the new Outlook repaint. It is a simulation. Send yourself one test and open it on a phone at night. That takes a minute and tells you more than any list.` },
  { slug: 'gmail-and-the-102-kb', topic: 'How it arrives', title: 'Gmail stops reading at 102 KB', summary: 'After that the email ends with a small link, and your unsubscribe line is behind it.', art: { pic: 'client-gmail' }, more: ['/features/export', '/for/newsletters', '/features/preview', '/blog/the-last-look'], body: `At the bottom of a long newsletter Gmail sometimes shows three dots and the words "Message clipped". Everything after that point is hidden until somebody clicks.

The limit is about 102 KB, and it counts the HTML. Pictures do not count, because they are loaded from another place.

## Why it matters

The end of an email holds the things that have to be there: your address and the link to unsubscribe. When people cannot find that link, they press Spam. That hurts the next email more than any typo.

It also breaks your numbers. The tiny picture that counts opens often stands at the end. If it is cut off, readers are missing in the report.

## What makes an email heavy

- Text pasted from Word or a website, with hundreds of hidden styles
- The same style written out again for every single line
- Very long links with tracking codes
- Twenty products in one email

## How to get it lighter

Paste text without its format. Take out sections that nobody would miss. Link to a page for the long version, and keep the first two paragraphs in the email.

The size stands in the preview in Letterplate, and the check warns you before you get there. If you use another tool, save the HTML and look at the size of the file.

One more thing: some platforms add code of their own when they send. Stay below 90 KB and you have room for that.` },
  { slug: 'words-for-pictures', topic: 'What it says', title: 'What to write when a picture does not load', summary: 'A description is one sentence. It decides if your email works for people who do not see the picture.', art: { id: 'new-collection' }, more: ['/features/preview', '/templates', '/blog/the-last-look', '/help/preview'], body: `Pictures are missing more often than you think. Some companies block them. Some people switch them off to save data. And people who cannot see use a program that reads the email aloud. All of them get the description, which is also called alt text.

## Say what the picture is for

Imagine you read the email to somebody on the phone. You would not say "image of a lamp". You would say what matters at this point.

- For a product: "Desk lamp with one arm, in orange"
- For a banner with words on it: exactly these words
- For a chart: what it shows. "Sign ups doubled between March and May"
- For a button that is a picture: what happens when you press it

## When to leave it empty

A line, a pattern or a shadow says nothing. Mark it as decoration and programs skip it. An empty description is better than "divider 3".

## Three mistakes

The name of the file, such as IMG_4032.jpg. The word "image" at the start, because the program says that already. And the same sentence that stands right below the picture, which people then hear twice.

## A quick test

Switch the pictures off in the preview and read what is left. Is it clear who writes, what it is about and where to press? Then the email works. If there is only a gray box, put the most important sentence into real text.` },
  { slug: 'spf-dkim-and-dmarc', topic: 'How it arrives', title: 'SPF, DKIM and DMARC without the headache', summary: 'Three entries at the place where you bought your domain. They tell mail apps that the email is really from you.', art: { id: 'account-verification' }, more: ['/features/campaigns', '/help/domain', '/security', '/blog/gmail-and-the-102-kb'], body: `Anybody can write any sender address on an email. That is how the system was built. Three short entries in the settings of your domain fix it, and since 2024 Gmail and Yahoo expect them from everybody who sends a lot.

## SPF: who may send

A list of servers that are allowed to send for your domain. When you use a platform, its servers have to be on the list. A domain has exactly one SPF entry, so a second service is added to the one that is there.

## DKIM: a seal

Every email gets a signature. The mail app compares it with a key that stands in your domain. If one letter was changed on the way, the seal is broken.

## DMARC: what to do about fakes

It tells mail apps what should happen when the other two fail. Start with "none", which only watches. When everything you send passes, move to "quarantine" and later to "reject".

## In which order

1. Copy the entries that your platform shows you. For your own domain in Letterplate they are under Integrations, then Delivery settings.
2. Put them where you bought the domain. The page there is often called DNS.
3. Wait. It can take a few hours.
4. Press Check. Send a test to a Gmail address, open it, and choose "Show original". Three times PASS is what you want to see.

## What they do not do

They prove who you are. They do not make people want your email. If many readers press Spam, the best entries in the world will not help.` },
  { slug: 'subject-lines-that-say-something', topic: 'What it says', title: 'Subject lines that say something', summary: 'Forty characters on a phone. Put the news in them, and use the preheader for the rest.', art: { id: 'weekly-digest' }, more: ['/features/ai-assistant', '/templates/newsletter', '/templates/promotions-sales', '/blog/words-for-pictures'], body: `The subject is the only part of your email that everybody sees. On a phone there is room for about 40 characters, and the first two words do most of the work.

## Name the thing

"Our newsletter for March" tells nobody what is inside. "Seven chairs you can still get" does. If you can move the subject to another email and it still fits, it is too general.

## Front to back

Put the word that matters at the start. "Your parcel arrives on Thursday" gets cut to "Your parcel arrives on". "Thursday: your parcel arrives" does not.

## The preheader is a second line

It stands next to the subject, in gray. If you leave it empty, apps take the first words they find, and that is often "View in browser". Write a sentence that goes on where the subject stops.

- Subject: "The slow table"
- Preheader: "Four things for a Sunday. Free delivery until midnight."

## What to leave out

- "Re:" when nobody wrote to you
- Capital letters for whole words, and three exclamation marks
- A deadline that comes back next week
- A first name, when half of your list has none

## Try two, not ten

Write five, throw three away, and test the other two on a part of the list. Look at the clicks and not at the opens. Apple Mail opens every email by itself, so an open says less than it used to.` },
  { slug: 'fonts-people-really-see', topic: 'How it looks', title: 'The font that people really see', summary: 'Your brand font shows in Apple Mail. Most others show the one you named second.', art: { id: 'magazine' }, more: ['/compatibility', '/features/brand-kit', '/help/fonts-in-gmail', '/templates/creative-portfolio'], body: `You chose a font with care. Gmail does not load it, and neither do most versions of Outlook. Both show the second font in the list. If nobody chose a second one, it is often Times New Roman.

## Choose the second font first

A few fonts are on nearly every computer and phone: Arial, Helvetica, Georgia, Verdana, Trebuchet and Courier. Design your email with one of these, look at it, and then put your brand font on top.

## Find one with the same width

The danger is not that it looks different. The danger is that the headline suddenly needs three lines. A narrow font such as Oswald and a wide one such as Verdana take very different room.

- For a clean sans such as Inter or Manrope: Arial or Helvetica
- For a book face such as Newsreader or Lora: Georgia
- For a narrow headline font: Arial, one size smaller

## When the letters are the design

A poster headline can be a picture. Use that for one line and not for the whole email, and write the same words into its description. Everything that people have to read stays text.

## In the editor

The font list shows for each font what Gmail and Outlook will show in its place. The preview then draws it that way, so you see the line breaks before your readers do.` },
  { slug: 'the-last-look', topic: 'What it says', title: 'The last look before you press Send', summary: 'Nine things to check in five minutes. An email cannot be corrected once it is out.', art: { id: 'event-reminder' }, more: ['/features/preview', '/features/campaigns', '/blog/words-for-pictures', '/help/test-email'], body: `A website can be repaired. An email cannot. It is worth getting up, fetching a coffee, and reading it one more time as if somebody else had written it.

## Read it

1. Read the whole text aloud. You will hear the sentence that is too long.
2. Compare names, prices, dates and weekdays with the place they came from. "Friday, 14 March" is wrong more often than you would think.
3. Look at the sender and the address that people answer to. Does somebody read it?

## Press everything

1. Open every link, also the logo and the small ones in the footer.
2. Copy the discount code and use it.
3. Open the link to unsubscribe.

## Look at it

1. On your own phone, in a test that you sent to yourself.
2. In the dark, and with the pictures off.
3. In Outlook, if companies are on your list.

## Then wait ten minutes

Most mistakes come to mind right after you have pressed the button. Set the time for sending ten minutes ahead. That is long enough for "oh no", and the campaign can still be stopped.

If something does go wrong, do not send a second email at once. A wrong comma needs no correction. A wrong price does, in one short and honest sentence.` },
];
export const guideBy = (slug: string) => GUIDES.find((g) => g.slug === slug);
/** How long it takes to read, at 200 words a minute. */
export const minutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).length / 200));
