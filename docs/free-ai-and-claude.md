# Free AI and Claude in the browser

Email Studio works without any AI and without a sending platform. This page describes what can be added for free, and what each part really is. The facts about other companies were read on their own pages on 23 December 2026 and can change.

| Part | What it is | Cost | What you do once |
| --- | --- | --- | --- |
| Claude in Chrome | An outside companion. Not an API, not connected to Gr8r | In paid Claude plans, Pro included | Install the extension, sign in |
| Google Gemini | Built-in assistant | Free tier of Google AI Studio | Create a key, paste it at `/connections` |
| Ollama | Built-in assistant for text, on your computer | Free | Install it, download a model |
| Brevo | Sends tests and campaigns | Free plan, 300 emails a day | Verify a sender, create a key |
| OpenAI, Anthropic API | Built-in assistant | Paid, optional | Nothing here needs them |

Never paste a key into a chat, an issue or this repository. Keys go into the form at `/connections`. They are tried once, encrypted with `CREDENTIALS_KEY`, and never sent back to the browser.

## Claude in Chrome

A Claude Pro plan is not an API key. Gr8r does not read, store or reuse a Claude session, and cannot see whether the extension is installed. It offers a guide at `/ai?tab=claude` and a brief to copy.

1. Add [Claude from the Chrome Web Store](https://chromewebstore.google.com/detail/claude/fcoeoabgfenejglbffodgkkbkcdhcgfn) to Google Chrome on a computer.
2. Sign in to Claude in the extension.
3. Open an email in the editor. In the menu with three dots choose "Copy brief for Claude".
4. Open the Claude panel, paste the brief, and allow the site.

The brief is built by `lib/email/brief.ts` from the open email: name, subject, style, brand kit, selection, content, canvas width and your request. It holds no keys. It tells Claude not to send, not to change the account and not to type passwords. That is an instruction to Claude, not a technical lock. The lock is in Gr8r: a campaign needs a review and an approval every time. Read [how to use Claude in Chrome safely](https://support.claude.com/en/articles/12902428-using-claude-in-chrome-safely).

## Claude Code with Chrome

This is for work on the code. The browser alone cannot change the repository. Claude Code changes the files and uses Chrome to look at the result. [Official page](https://code.claude.com/docs/en/chrome).

1. `npm run dev` in the project folder.
2. In a second terminal, in the same folder: `claude --chrome`. Sign in with `/login` and a Claude plan. API keys do not work for this, and neither does WSL.
3. `/chrome` shows whether the extension is connected.
4. Ask it to open `http://localhost:3000`, test the editor, read the console, fix the code and look again. If the page asks for a sign in, do that yourself.

## Gemini, free models only

- `GEMINI_FREE` in `lib/email/connect.ts` lists the models that Google marks as free of charge on its [price page](https://ai.google.dev/gemini-api/docs/pricing). Everything else counts as paid.
- Paid models are left out of the list and refused in `session()` in `lib/server/ai/providers.ts`, before a request leaves the server. The switch "Free models only" on the connection turns this off, after a question.
- The model never changes by itself, and no other provider steps in.
- A limit for the minute is waited out, twice at most, and the wait is shown. A used up day is reported at once.
- **Gr8r cannot see whether billing is on in your Google project.** With billing on, Google charges for every model, also for the free ones. Leave it off.
- On the free tier Google may use the content to improve its products. Leave out private customer data.

## Ollama

The browser talks to Ollama directly (`lib/client/ollama.ts`), also on the hosted site. The email goes to no server. Only addresses on this computer or in a private network are accepted.

- A local copy of Gr8r on `localhost` works at once. The hosted site needs `OLLAMA_ORIGINS` set to its address. The Integrations page detects this and shows the command.
- Chrome may ask whether the site may reach your local network.
- Models are read, never downloaded. Memory needs are an estimate: file size plus a fifth, plus 1 GB.
- Models that run on Ollama's cloud are left out.
- Small models change text, subject and preheader, or write a first draft in a fixed layout (`lib/email/local-ai.ts`). An answer that drops a link or a merge tag is not used.

## Test emails with Brevo

A test is sent as a transactional email to the addresses you enter, one message each. The sender has to be verified in Brevo. "Accepted" means Brevo took the message. "Delivered" appears only when Brevo's own log says so. If there is no word within about a minute, the app says that it is not confirmed. Resend works the same way, when the key may read.

## What has been tested, and what has not

The automated tests run against stand-ins in `tests/fakes.ts`, which follow the published formats. No real Google, Ollama or Brevo account was used, and Claude in Chrome needs a person signed in to Claude. Try each one once with your own account before you rely on it.
