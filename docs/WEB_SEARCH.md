# Web search buttons (when the library has no answer)

## What the page does
- **No confident match:** a box "Search official Haryana websites" appears at the top with five buttons.
- **Answer found:** a smaller box "Check for newer orders on official websites" appears under the answers, because a newer Finance Department order may not be in the library yet.
- Every button opens a new tab. Nothing is sent from this page; no account or key is needed.

| Button | What it opens | Trust level |
|---|---|---|
| Google (official sites only) | Google search limited to the sites listed below | Official pages only, but you choose which result to open |
| Bing (official sites only) | Same, on Bing | Same |
| Google AI Mode | Google's AI answer with a prompt asking for rule number, notification number, date and link | AI: can be wrong |
| Copilot | Microsoft Copilot with the same prompt | AI: can be wrong |
| Perplexity | Perplexity with the same prompt (shows its sources) | AI: can be wrong |

If an AI page opens empty, tap in its box and paste: the question was copied when you tapped the button.

## How to use the result safely
1. Use the AI answer only to learn the **notification number and date**.
2. Open the official PDF (finhry.gov.in, csharyana.gov.in, egazetteharyana.gov.in).
3. Confirm the rule text there before acting.
4. Add that PDF to the library so the page answers it next time: [ADD_A_DOCUMENT.md](ADD_A_DOCUMENT.md).

## Change the sites or buttons
Edit `site/websearch.js` on GitHub (pencil icon):
- Add a site: one new line in `SITES`, for example `'hrylabour.gov.in',`
- Remove a button: delete its line in `ENGINES`.
Commit to `main`; the page republishes in about 10 minutes.

## Why there is no answer box inside the page
Free in-page web search needs an API key (Google, Bing and Brave all require one) or an unreliable unofficial service. The buttons give the same result with no key and no cost.

## Find official PDFs for a topic (for whoever maintains the library)
Edit `registry/discover.txt` on GitHub, put one topic per line, commit. The "Discover official documents" job searches finhry.gov.in, csharyana.gov.in, haryanahealth.gov.in and schooleducationharyana.gov.in and writes the PDF links it finds to `registry/DISCOVERED.md` (about 10 to 20 minutes). Pick the right PDFs and add them with the form.
