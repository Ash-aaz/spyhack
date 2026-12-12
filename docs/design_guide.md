# Design guide

How the application looks, reads and moves. Every agent and human building UI follows this file. If something you need is not covered, pick the option a 1960s government registry would have chosen, and add it here in the same PR.

Event theme: **A Blast from the Past (The Cold War)**.

## The concept: the registry

The app is a paper intelligence registry, the back office where reports arrived, were logged, graded, filed and turned into cables. It is not a hacker terminal, a war room or a spy film.

A report arrives in the in tray. It is typed onto a sheet, graded with a stamp, filed into a folder with related reports, and summarised in a cable that an analyst signs off. Those are our five pipeline stages, and each one already has a paper object. Use the object; do not invent a widget.

One rule explains most of the visual system:

| Who made the mark | How it looks | Why |
|---|---|---|
| The form (our UI chrome) | Printed: sans-serif, black | Forms were printed in bulk |
| The source material and the cable | Typed: typewriter face, black | Reports and cables were typed |
| The machine (any AI or automated judgement) | Stamped: violet, condensed capitals | Stamps are fast, uniform, impersonal |
| The human analyst | Blue pencil: blue, italic | Officers annotated in coloured pencil |

A viewer can always tell at a glance whether a judgement came from the machine or a person. That is the point of the product (reliable AI with a human in charge), so never blur it. Nothing typed or printed is ever violet or blue. Nothing the machine decides is ever blue.

## Banned

These read as generated or as theme-park Cold War. Do not ship any of them.

**Generic AI look**
- Dark blue, navy or slate backgrounds. No dark mode at all.
- Red, green and amber as status colours, on buttons, badges, dots, borders or text. There is no red, green or amber anywhere in this app.
- Gradients of any kind, including on backgrounds, buttons, text and charts.
- Glows, blurs, glass panels, soft grey drop shadows.
- Grids of identical rounded cards. Pills. Rounded buttons.
- Icon-library icons used as decoration, sparkle icons, emoji.
- Inter, Roboto, Space Grotesk, Poppins, or the system font stack.
- Uppercase letter-spaced labels above headings, meta strings joined with middle dots, arrows appended to buttons and links.
- Fade-and-slide entrances, hover lifts, skeleton shimmer, spinners.
- Words: "AI-powered", "smart", "insights", "seamless", "Oops", "magic". No exclamation marks.

**Cold War kitsch**
- Green or amber text on black, CRT scanlines, glitch effects, radar sweeps, falling characters.
- Hammer and sickle, red stars, mushroom clouds, radiation trefoils, national flags, caricatures of any nationality.
- Corkboard with red string. Magnifying glasses. Trench coats.
- Distressed or "broken typewriter" fonts, coffee rings, torn edges, crumpled paper photos, fake fold lines, burn marks.
- "TOP SECRET" stamped on everything.
- Any real crest, seal or logo (NCSC, GCHQ, MI5, CIA, KGB, Stasi, arcX or any other). Our organisation is fictional.
- A typing animation on anything except the cable (see Motion).

## Inspirations

Real Cold War material, and the one thing we take from each.

- **Registry files and minute sheets.** Buff folders, a reference number on the tab, a ruled sheet inside where each officer adds a dated, initialled note. *Take:* the folder is a campaign; the minute sheet is the analyst feedback log.
- **Diplomatic and signals cables.** Rigid header (precedence, date-time group, from, to, subject), then numbered paragraphs. Kennan's 1946 "Long Telegram" is the famous one. *Take:* the briefing output is a cable, and the header carries the metadata.
- **Message precedence.** ROUTINE, PRIORITY, IMMEDIATE, FLASH. *Take:* this is our severity scale. Four words, no colours.
- **Venona decrypts.** US translations of Soviet cables, declassified in 1995, with honest gaps typed inline, such as "[3 groups unrecovered]". *Take:* this is how we show missing or unverified data. Never hide a gap; type it in brackets.
- **Card indexes.** Security services ran on millions of index cards cross-referencing people, addresses and files. *Take:* extracted indicators (domains, addresses, accounts) are index cards with "see also" references to the folders they appear in.
- **Rubber stamps and grading.** Source and information grades stamped or written in the margin, for example "B2". *Take:* the Admiralty grade is a stamp, and it is the signature element of the whole interface.
- **The Moscow–Washington hotline.** Set up in 1963 as a teleprinter link, not a red telephone. Text arrived line by line. *Take:* the cable prints once, line by line, when generated.
- **Rainbow Codes.** British projects were named with a colour and a noun: Blue Streak, Yellow Sun, Blue Danube. *Take:* each detected campaign gets a generated codename in that pattern, in capitals, for example "GREY HERON".
- **Exercise traffic.** Drill messages were prefixed "EXERCISE EXERCISE EXERCISE" so nobody mistook them for real. *Take:* a fixed banner, top and bottom of every screen and every exported cable, marks our data as fictional.
- **Spirit duplicators.** Office copies came out in a distinctive violet ink. *Take:* the machine's colour.
- **IBM typewriters.** Courier was drawn for IBM in the 1950s and became the look of the typed government page. *Take:* our typed face.
- **Mid-century printed forms.** Boxed fields, a small printed label in the top-left of each box, a form number in the corner. *Take:* every input and every data panel is a form box.

Mood references only, do not copy imagery: the 1980 UK "Protect and Survive" booklet for flat, blunt public-information layout; the offices in film and TV adaptations of le Carré for the feeling of a tired, methodical bureaucracy.

## Colour

Six colours. No tints, no opacity variants, no additions.

| Token | Hex | Role |
|---|---|---|
| `--desk` | `#5C665C` | Page ground. Filing-cabinet grey-green. |
| `--folder` | `#D2BC8A` | Folders, the in tray, navigation tabs. Buff card. |
| `--sheet` | `#EEEBE1` | Any typed or printed sheet. Typing paper. |
| `--ink` | `#161616` | All printed and typed text, all rules. |
| `--stamp` | `#5A3E99` | Machine marks only. Duplicator violet. |
| `--pencil` | `#1F56A6` | Analyst marks only. Blue pencil. |

- Secondary text is `--ink` at a smaller size or lighter weight, not grey.
- Text sits on `--sheet` or `--folder`. The only text allowed directly on `--desk` is the exercise banner, set in `--sheet`.
- Check every text and background pair meets WCAG AA before merging.

### Status without traffic lights

Meaning is carried by words, weight and pattern, so it survives a projector, a greyscale print and colour blindness.

| Meaning | Encoding |
|---|---|
| Severity | Precedence word. ROUTINE and PRIORITY in plain type; IMMEDIATE underlined; FLASH as a solid `--ink` bar with `--sheet` text. |
| Source reliability and credibility | Admiralty stamp, letter and number, for example "B2", with the plain-English meaning printed beside it. |
| Likelihood | The yardstick phrase in words, plus a ruled scale with the band hatched. Denser hatching means more likely. |
| Verified, unverified, contradicted | Solid box, outlined box, struck-through text. Always with the word. |
| Machine or human | `--stamp` or `--pencil`, as above. |
| Success and failure of an action | A typed line in the register saying what happened. No toast colours. |

Use the exact Admiralty and yardstick wording from `docs/research/`. Do not paraphrase the scale phrases.

## Type

Two families, both open licence. Self-host the font files in the repo; venue wifi will fail.

- **IBM Plex Sans** (with **IBM Plex Sans Condensed** for stamps): everything printed. Form labels, navigation, buttons, headings.
- **Courier Prime**: everything typed. Source material, extracted text, the register, the cable.

| Role | Face | Size / line height | Notes |
|---|---|---|---|
| Screen title | Plex Sans 600 | 28 / 34 | One per screen. Sentence case. |
| Section heading | Plex Sans 600 | 18 / 24 | |
| Form label | Plex Sans 400 | 12 / 16 | Sentence case, top-left inside the box. |
| Printed body, buttons | Plex Sans 400 / 500 | 15 / 22 | |
| Typed body | Courier Prime 400 | 15 / 24 | Max 72 characters per line, like a typed page. |
| Cable header | Courier Prime 700 | 15 / 24 | Capitals, as on real cables. |
| Stamp | Plex Sans Condensed 700 | 14 to 40 | Capitals, tight tracking. |
| Analyst note | Plex Sans 400 italic | 15 / 22 | `--pencil`. |

Capitals are for stamps, cable headers, codenames and the exercise banner. Everything else is sentence case. No letter-spaced capitals.

Left-align everything. Never centre body text; never justify.

## Layout

A desk with three things on it. Not a dashboard.

```
+--------------------------------------------------------------------+
| EXERCISE EXERCISE EXERCISE          FICTIONAL DATA                  |  banner on --desk
+--------------+--------------------------------------+---------------+
| IN TRAY      | [Collection][Processing][Analysis]   | MINUTE SHEET  |
| (--folder)   | [Cable]      <- folder tabs          | (--sheet)     |
|              +--------------------------------------+               |
| register of  |                                      | machine       |
| items, one   |   the open sheet (--sheet)           | assessment    |
| typed line   |                                      | (stamps)      |
| each         |   typed source, index cards,         |               |
|              |   or the cable                       | analyst notes |
| FLASH ...    |                              [B2]    | and sign-off  |
| ROUTINE ...  |                                      | (blue pencil) |
+--------------+--------------------------------------+---------------+
| EXERCISE EXERCISE EXERCISE          FICTIONAL DATA                  |
+--------------------------------------------------------------------+
```

- **In tray (left, about 280px):** a register, one typed line per item: date-time group, precedence, source, short subject. A ruled ledger, not cards. Sorted by precedence, then time.
- **Open file (centre, flexible, sheet max width about 760px):** folder tabs across the top for the pipeline stages. They are a real sequence, so they stay in cycle order. The sheet below shows the current stage.
- **Minute sheet (right, about 340px):** the machine assessment at the top, analyst notes beneath in date order, sign-off at the bottom.
- Spacing on an 8px unit. Sheets have 32px padding.
- Corners are square. The only exception is index cards, 3px.
- Depth comes from overlap: a sheet sits on a folder with a 1px `--ink` edge. A stack is shown by one or two offset outlines behind it. No shadows.
- Rules are 1px `--ink`. Form boxes are ruled on all four sides.
- Below about 900px wide, the three zones stack in the same order. The demo runs on a laptop and a projector; do not spend time on phone layouts.

## Components

- **Exercise banner.** Fixed at top and bottom. Also printed at the head and foot of every exported cable. Never removable.
- **Register line.** One row per item in the in tray. Selected row is inverted (`--ink` ground, `--sheet` text). Unread rows are bold.
- **Typed sheet.** The source item, verbatim, in Courier Prime. Extracted indicators are underlined in `--stamp`, because the machine found them.
- **Index card.** One per indicator: the value, its type, first seen, and "see also" lines naming the folders it appears in.
- **Folder.** A campaign. Buff, with a tab showing its codename and reference number. Opens to a list of the sheets filed in it.
- **Grade stamp.** The signature element. Admiralty grade in a ruled rectangle, `--stamp`, rotated between -4 and 3 degrees (fixed per item, not random on each render), overlapping the top-right corner of the sheet. Next to it, printed in plain text, what the grade means and the reasons. Use the stamp treatment nowhere else except the "Machine assessment" heading.
- **Yardstick.** A ruled horizontal scale with the standard phrases along it and the assessed band hatched. Confidence (low, moderate, high) printed beneath in words.
- **Gap marker.** Missing or unverified data typed inline in square brackets, for example "[sender domain age not established]". Never an empty cell, a dash or "N/A".
- **Cable.** The briefing. Header block in capitals: precedence, date-time group (format `121530Z DEC 26`), FROM, TO, SUBJECT. Then numbered paragraphs: the first is the bottom line, and each key judgement cites the reference numbers of the sheets it rests on. Reference numbers are links.
- **Minute.** An analyst note: blue pencil italic, with date-time group and initials. Agreeing with, amending or rejecting a machine judgement is always a minute, and a rejected machine stamp is struck through in `--pencil`, never deleted.
- **Buttons.** Rectangular. Primary: `--ink` ground, `--sheet` text. Secondary: 1px `--ink` outline. One primary button per zone. Focus is a 3px `--ink` outline offset by 2px.
- **Form fields.** Ruled boxes with the label printed inside the top-left. Input text is typed (Courier Prime).
- **Charts.** `--ink` only, with hatching and direct labels. No legends, no colour series. A link chart of a campaign uses boxed entities and straight ruled lines.
- **Images under examination.** Shown on the sheet with a 1px rule and a typed caption of what was checked. Do not filter, tint or age them.

## Words

The voice is a registry clerk: exact, brief, unexcited. Sentence case, active verbs, no adjectives that sell.

- Name things by the paper object: in tray, sheet, folder, index card, cable, minute. Use the same word everywhere.
- Buttons say what happens: "Grade item", "File in folder", "Draft cable", "Sign off", "Refer back". The confirmation uses the same verb: "Filed in GREY HERON."
- Machine judgements are headed "Machine assessment". Human ones are headed with the analyst's initials. Never write "AI thinks" or give the machine a name or personality.
- The machine never states a verdict as fact. It writes "assessed likely forged, moderate confidence", with reasons and sheet references.
- Empty state: "In tray empty. Add reports to begin."
- Waiting state: a typed line saying what is being done, for example "Comparing against 41 filed sheets." No spinner.
- Error: what failed and what to do, for example "Could not read attachment 2. File it manually or refer back." No apology.
- Timestamps are date-time groups in Zulu time. Reference numbers follow one pattern throughout, for example `REG/26/0147`.

## Motion

Two movements exist. Both answer a user action. Nothing else animates.

1. **The stamp.** When an item is graded, the stamp appears at 115% scale and settles to 100% in about 120ms. No bounce.
2. **The cable.** When a cable is drafted, it prints top to bottom, line by line, in under 1.5 seconds in total. Any key or click completes it instantly. It never replays on revisit.

Everything else changes state instantly. With `prefers-reduced-motion`, both movements are skipped.

## Before you open a PR

- [ ] No colour outside the six tokens. No red, green or amber. No gradient, shadow, blur or rounded corner (index cards excepted).
- [ ] Every machine mark is violet and stamped; every human mark is blue pencil; nothing else uses those colours.
- [ ] Every status is readable in greyscale.
- [ ] Every gap is typed in brackets, not hidden.
- [ ] Exercise banner present top and bottom, and on the exported cable.
- [ ] Only the two font families, loaded from the repo.
- [ ] Nothing from the Banned list. No real organisation's crest or name presented as ours.
- [ ] Keyboard focus visible on every control; text contrast meets AA.
- [ ] Take a screenshot and compare it against this guide. If it could pass for any other team's dashboard with the colours swapped, it is wrong.
