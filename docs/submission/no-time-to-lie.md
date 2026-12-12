# No Time to Lie: ECHO Check

Desk: https://spyhack-liart.vercel.app/check/. Dry run: [`larp.md`](../../larp.md), Check section.

## Submission text

ECHO Check is for a press officer who has minutes to decide whether to repeat a story. You give it a news report as pasted text, a link, an image, a short clip or a PDF, and it marks each sentence by who stands behind it, which is a named source, another news outlet, an unnamed source or nobody. It then says in one line whether to repeat the story, hold it or rebut it, with its reasons and what to check next, and it never says "fake" or "true". Pressing a button looks up the named sources in news headlines and Wikipedia, so an invented expert who can't be found is flagged. Links and PDFs are read by our own server, so the text is the document's own. On 30 test reports the rules handled 16 correctly. A fake that invents a named expert passes the rules, and the web check meant to catch that has not been measured yet.

## How it meets each judging criterion

| Criterion (guide order) | What we show on screen | Honest status |
| --- | --- | --- |
| Detection approach | Sentence marks by kind of source, then a standing and a decision. **More**, then **Limits**, shows the measured result, 16 of 30 test reports handled correctly by the rules, and 14 of the 16 ordinary ones. | Partly. Tested on 30 fictional real and fake examples with a number. Not re-measured with the model or on real documented false stories, and the web check is not measured |
| Explainability | Click a sentence to see why it got its mark and the words that matched, the answer gives its reasons, and **Check named sources on the web** says where it looked. The person can change any mark and undo it. | Shown working |
| Working demo | The judge's own article, link, image or PDF goes in through **Add**, using **Link** or **File**. Links and the test PDF and image have been run on the live site. | Shown working for text, links, images and PDFs. Clips only tried with stand-in data |
| Limits and misuse | **Limits** under **More** covers what the rules get wrong with numbers, model error, search bias, hidden instructions, data sent to Google and edited media not being detected. A state actor evades the rules by inventing a named expert, which all 8 such fakes in our test did. It never labels anything fake, which limits the free-speech risk, since it describes sourcing and leaves the decision to a person. | Shown working on screen. The web check that answers the main evasion is not measured |
| Real-world fit | Built around a press officer's decision to repeat, hold or rebut, with a printable sheet. | Shown working. Not tried by a press officer, and printing not tested |
| Presentation | The 2:15 script below, with one number and one limit. | Rehearse |

## Spoken pitch (2 minutes 15 seconds)

Start with Check open on **Add** at `/check/`, with `test/check/01-named-sources.txt` copied to the clipboard and the test folder open on the desktop.

| Time | Who | On screen | What they say |
| --- | --- | --- | --- |
| 0:00 | A | Check on **Add**, empty box. | "Check answers No Time to Lie by helping a press officer decide whether something is real enough to repeat, and it gives reasons rather than just saying fake. Disinformation usually sounds confident and well supported, and the quickest honest test is to ask who is actually named as standing behind each claim." |
| 0:20 | A | Paste `01-named-sources.txt`, press **Read it**. | "This is an invented news report. Check marks every sentence by who's behind it, which is a named source, another outlet, an unnamed source or nobody." |
| 0:30 | B | **Read** step. Point to "Hold this one" and "3 claims: 1 with a named first-hand source". Click a sentence. | "The answer is at the top, hold this one, and underneath it says why. Clicking a sentence shows the exact words that gave it its mark, and if the press officer disagrees they can change it and undo it." |
| 0:50 | B | Press **Check named sources on the web**. | "Now we look the named source up in news headlines and Wikipedia. The estates manager in this report is invented, so she comes back as not found, which is how a made-up expert gets caught." |
| 1:05 | B | **Decide**. | "The decision is written out with what to check next, and there's a sheet they can print." |
| 1:15 | C | Go back to **Add**. Choose **Link** for the judge's link, or **File** for their image or PDF, and press **Read it**. If the judge has nothing, use `fictional-post.png`. | "We'd like to run your own example now, so if you have a link, an article, a screenshot or a PDF, we'll put it in here. A link or a PDF is read by our own server, so this is the document's real text and not a model's summary. An image is read by the Gemini model, and we'll say what comes back." |
| 1:40 | C | Read the result aloud, then open **More**, then **Limits**. | "In terms of accuracy, on 30 test reports the rules handled 16 correctly, and 14 of the 16 ordinary ones. However, a fake that invents a named expert passes the rules, and all 8 of those in our test did. The web check is there to catch them, but it hasn't been measured yet." |
| 2:00 | C | Stay on **Limits**. | "Check never says fake or true, since it only shows how a report is sourced and leaves the call to a person, and this page lists what it gets wrong." |
| 2:15 | | Stop and take questions. | |

## 30-second version

Open with `01-named-sources.txt` already read. A: "Check helps a press officer decide whether to repeat a story by showing who stands behind each sentence, and here it says hold this one." B presses **Check named sources on the web**: "The named expert is invented, so she comes back as not found." C runs the judge's link or file through **Add**: "On 30 test reports the rules handled 16 correctly, but fakes with invented experts pass the rules and the web check hasn't been measured."

## Likely questions and plain answers

| Question | Answer |
| --- | --- |
| Why should we trust it? | It doesn't ask you to. It shows the words behind every mark and where the web check looked, and the press officer can change any mark. It never says fake or true. |
| What about the model? | The rules do the marking. Gemini only runs when you press a button, to read an image or a clip, or to judge whether the named sources turn up in the headlines and Wikipedia pages our server fetched. Links and PDFs are read by our server, since when we let the model open links itself it made up article text. Its output is marked as the model's, and if the free-tier call fails the desk says so and keeps its rule-based result. |
| What did you not get done? | We haven't re-measured Check with the model or on real documented false stories, the web check isn't measured, and clips have only been tried with stand-in data. It also reads a report that only relays other outlets as having a named source, which is a known weak spot. |
| A fake with an invented named source looks fine to your rules. So what's the point? | That's right, all 8 of those in our test passed the rules, which is why we added the web check that looks for the named person in news headlines and Wikipedia. It caught the invented estates manager in the demo, but we haven't measured how often it catches them, so we don't claim it does. It searches headlines and Wikipedia, not the whole web. |
| How would a state actor get round it? | By inventing a named expert, by citing a real person who did say something similar, or by building a few fake pages so the name can be found. The Limits page covers the risks we know about, including that edited media isn't detected. |
| What about bias and free speech? | It doesn't label or remove anything, it only describes how a story is sourced, so the risk is mainly that an unnamed but genuine source looks weak. That's why the press officer makes the decision, and why "hold" is an option rather than "fake". |
| Is 16 of 30 good? | It's honest rather than good. The rules handle 14 of the 16 ordinary reports, and most of what they miss is the deliberately built fakes, including all 8 with invented experts, which is the gap the web check is meant to close once it's measured. |
| Whose data does it send where? | Links and PDFs go to our own server to be read, and pressing a model button sends the content to Google, which the Limits page says. That's one reason all our test material is invented. |

## If something breaks on stage

If the judge's link or file won't load, say so plainly and run `test/check/college-car-park-notice.pdf` or `test/check/fictional-post.png` from the desktop instead, or paste the article's text into the box.
If the web check or image reading fails, say the free-tier model call failed and the rules are still running, then carry on to **Decide** and **Limits**.
