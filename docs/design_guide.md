# ECHO design guide

How Operation ECHO looks, reads and behaves. Everyone building UI follows this file. It is written for a build that freezes at 16:00, so it only covers what the demo needs. If something is not covered, choose the plainest option and move on.

Event theme: **A Blast from the Past (The Cold War)**.

## What the design has to prove

The pitch asks one question: twenty-two reports repeat a warning, so how many independent sources are there? The interface exists to make the answer visible from the back of a room.

**The moment to protect:** a judge adds ten more copies. The mention count goes up. The traced-origin count does not move, and neither does the brief. Then one independent record is added and the finding changes. If a design choice does not help that moment read clearly on a projector, cut it.

## The concept: a registry desk

ECHO is a paper intelligence registry, the back office where reports were logged, traced to their source and turned into a brief. It is not a hacker terminal, a war room or a security dashboard.

Paper already has a word for a report that only repeats another: a **carbon copy**. That is the visual idea. Copies stack up behind their original. A stack can get thicker without there being more evidence.

### Three kinds of mark

| Who made it | How it looks | Used for |
|---|---|---|
| The record | Black ink. Typed text, solid ruled lines. | Original item text, explicit references between items, anything stated in the evidence |
| The machine | Violet, dashed, stamped | Possible links it inferred, claims it suggested, any drafted or precomputed text |
| The analyst | Blue pencil, italic | Excluding and restoring a source, edits to the brief, confidence, approval |

A judge can always see whether something is in the evidence, guessed by the machine, or decided by a person. Never blur these. Nothing in the record is violet or blue. Nothing the machine produced is ever shown in black ink or blue pencil until the analyst approves it, and approved text keeps a small violet "machine draft, approved" note.

### Four things that never merge

Each has its own box and its own encoding. There is no combined score, risk meter or overall rating anywhere.

| Dimension | Belongs to | Shown as |
|---|---|---|
| Source reliability | An item's source | A letter with its meaning in words, for example "C, fairly reliable" |
| Evidence for the claim | A finding | Three typed counts: mentions, traced origins, unresolved links |
| Analyst confidence | A finding | Low, moderate or high, in words, in blue pencil, with reasons |
| Incident urgency | The case | A precedence word: ROUTINE, PRIORITY, IMMEDIATE or FLASH |

## Banned

**Generic AI look**
- Dark blue, navy or slate backgrounds. No dark mode.
- Red, green or amber anywhere, on buttons, badges, dots, edges or text.
- Gradients, glows, blurs, glass panels, drop shadows.
- Grids of rounded cards, pills, rounded buttons, stat tiles with an icon.
- Decorative icons, sparkle icons, emoji.
- Inter, Roboto, Space Grotesk, Poppins, or the system font stack.
- Letter-spaced capital labels above headings, middle-dot separators, arrows on buttons.
- Entrance animations, hover lifts, shimmer, spinners, animated graph edges.
- Words: "AI-powered", "smart", "insights", "dashboard", "Oops", "magic". No exclamation marks.

**In Tailwind terms:** no default colour classes (`slate`, `gray`, `blue`, `red`, `green`, `amber` and the rest), no `rounded-*`, no `shadow-*`, no `bg-gradient-*`, no `backdrop-*`, no `animate-*`. Use only the tokens below.

**Cold War kitsch**
- Green or amber text on black, scanlines, glitch effects, radar sweeps.
- Hammer and sickle, red stars, mushroom clouds, flags, caricatures of any nationality.
- Corkboard with red string. The trace is a ruled diagram, not a conspiracy wall.
- Distressed fonts, coffee rings, torn or crumpled paper, fake fold lines.
- "TOP SECRET" stamps. Any real crest, seal or logo. The organisation in the case is fictional.

## Inspirations

Real Cold War material, and the one thing taken from each.

- **Operation Denver.** The Soviet-bloc disinformation campaign in which outlets cited one another until a planted claim looked widely confirmed. *Take:* this is the product. The name ECHO and the opening line of the pitch come from it.
- **Carbon copies.** Typists made duplicates with carbon paper; copies were marked and filed behind the original. *Take:* repeated reports stack behind their source.
- **Venona decrypts.** Translations of Soviet cables with honest gaps typed inline, such as "[3 groups unrecovered]". *Take:* unknowns are typed in square brackets and never hidden, including the unknown source behind the earliest item.
- **Registry minute sheets.** Each officer added a dated, initialled note to the file, and nothing was erased. *Take:* the analyst log. Excluding a source strikes it through; it is never deleted.
- **Cables.** A rigid header, then numbered paragraphs. *Take:* the brief.
- **Message precedence.** ROUTINE, PRIORITY, IMMEDIATE, FLASH. *Take:* urgency in words, not colours.
- **Spirit duplicators.** Office copies came out in violet ink. *Take:* the machine's colour.
- **IBM typewriters.** Courier was drawn for IBM in the 1950s. *Take:* the typed face.
- **Printed government forms.** Ruled boxes with a small label inside the top-left corner. *Take:* every panel and input.
- **Exercise traffic.** Drill messages were marked so nobody mistook them for real. *Take:* the fixed FICTIONAL EXERCISE banner.

## Colour

Six colours. No tints, opacity variants or additions.

| Token | Hex | Role |
|---|---|---|
| `desk` | `#5C665C` | Page ground. Filing-cabinet grey-green. |
| `folder` | `#D2BC8A` | Inbox, tabs, the trace canvas. Buff card. |
| `sheet` | `#EEEBE1` | Any sheet, slip or form box. Typing paper. |
| `ink` | `#161616` | The record: text, rules, solid links. |
| `machine` | `#5A3E99` | Machine marks only. |
| `pencil` | `#1F56A6` | Analyst marks only. |

Add these as the only colours in the Tailwind theme. Secondary text is `ink` at a smaller size, not grey. The only text placed directly on `desk` is the banner, in `sheet`. Check contrast meets WCAG AA once the first screen exists.

## Type

Two families. Install them from npm (`@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-sans-condensed`, `@fontsource/courier-prime`) so they are bundled and work with wifi off.

- **IBM Plex Sans**: the form. Labels, tabs, buttons, headings.
- **Courier Prime**: the record. Item text, the inbox register, counts, the brief.
- **IBM Plex Sans Condensed 700, capitals**: stamps and the banner only.

Sizes are set for a projector.

| Role | Face | Size / line height |
|---|---|---|
| The analyst's question | Plex Sans 600 | 26 / 32 |
| Section heading | Plex Sans 600 | 18 / 24 |
| Form label | Plex Sans 400 | 13 / 16 |
| Buttons, printed body | Plex Sans 500 | 16 / 22 |
| Typed body | Courier Prime 400 | 16 / 24, max 72 characters per line |
| Counts | Courier Prime 700 | 32 / 36 |
| Analyst notes | Plex Sans 400 italic, `pencil` | 16 / 22 |

Sentence case everywhere except stamps, the banner, precedence words and the brief header. Left-align everything.

## Layout

```
+----------------------------------------------------------------------+
| FICTIONAL EXERCISE                                                   |
+----------------------------------------------------------------------+
| Should we warn staff that the portal is compromised?       PRIORITY  |
+-------------+-----------------------------------+--------------------+
| INBOX       | [Trace] [Item] [Brief]            | FINDINGS           |
| (folder)    +-----------------------------------+                    |
|             |                                   | Alleged compromise |
| one typed   |   trace canvas (folder)           |  Mentions       22 |
| line per    |   slips (sheet) joined by         |  Traced origins  1 |
| item        |   solid ink and dashed violet     |  Unresolved      3 |
|             |   lines                           |                    |
|             |                                   | Suspicious messages|
|             |                                   |  ...               |
|             |                                   +--------------------+
|             |                                   | ANALYST LOG        |
|             |                                   | (blue pencil)      |
+-------------+-----------------------------------+--------------------+
| FICTIONAL EXERCISE                                                   |
+----------------------------------------------------------------------+
```

- **Question bar.** The decision the duty analyst has to make, always visible, with case urgency at the right. The plan says to start from the decision, so the screen does too.
- **Inbox (left, about 300px).** A register with one typed line per item: evidence ID, time, type, source. A ruled ledger, not cards. The selected line is inverted (`ink` ground, `sheet` text).
- **Centre.** Three tabs. Trace is the default view and the one the demo lives in.
- **Findings (right, about 360px).** One form box per claim, stacked, so the two claims are visibly separate. Analyst log beneath.
- 8px spacing unit. Square corners. 1px `ink` rules. Depth comes from overlap and offset outlines, never shadows.
- Build for a laptop at 1280px and up. Do not spend time on phone layouts.

## Components

### Banner
"FICTIONAL EXERCISE", fixed at the top and bottom of every screen and printed at the head and foot of the exported brief. Never removable.

### Trace (React Flow)
- **Canvas:** flat `folder`. No dot grid, no minimap, no default React Flow styling. Keep zoom controls only if restyled as plain square buttons.
- **Slip (node):** a `sheet` rectangle with a 1px `ink` edge. Evidence ID in bold type, then source and time. No coloured header strip, no icon, no visible connection handles.
- **Carbon stack:** when several items explicitly repeat one item, the count of copies is typed on the origin slip ("21 copies") and the copies sit behind it as offset outlines, up to three visible. Expanding the stack fans the copies out as individual slips. Adding copies makes the typed number rise and nothing else change.
- **Explicit reference (edge):** solid `ink`, 1.5px, straight or right-angled. Never curved, never animated.
- **Possible link (edge):** dashed `machine`, 1.5px. It never merges two items into one origin and it counts under "Unresolved links".
- **Reason slip:** clicking any line opens a small sheet beside it stating the relationship type and the reason, quoting the words in the item that support it. For a possible link it states plainly that similar wording alone does not establish a common origin.
- **Unknown earlier source:** the earliest item found is not labelled "origin". It is labelled "earliest item found" and has a short solid line running to an outlined, empty slip that reads "[earlier source not established]".
- **Excluded source:** the slip stays where it is with a single diagonal `pencil` line through it and "Excluded" with initials and time. Its lines stay visible. Nothing is removed from the canvas.
- **Independent record:** an ordinary slip with no line to the stack. Its separateness is the point, so give it clear space rather than decoration.
- **Fallback if the graph is cut at 14:00:** a grouped evidence list. Each traced origin is a sheet; its copies are indented typed lines beneath it with the reason for each link; unresolved items sit in their own group headed "Unresolved". Same marks, same colours.

### Finding
A form box per claim containing, in this order: the claim in one sentence; the three counts; evidence for and evidence against as lists of evidence IDs (each a link that selects the item); analyst confidence with reasons; gaps in square brackets.

**Showing a change.** When an analyst action alters a count or a judgement, the old value stays, struck through in `pencil`, with the new value typed beside it, until the next action. A value that did not change gets no mark. This is how the room sees that ten more copies changed the mention count and left the rest alone. No animation.

### Item
The original text, verbatim, in Courier Prime on a sheet, headed by evidence ID, type, time, source and source reliability. Explicit references inside the text are underlined in `ink` and select the referenced item. "Exclude from assessment" and "Restore" live here and on the slip.

### Analyst log
A dated, initialled line in `pencil` italic for every analyst action. Each line that can be reversed has an "Undo" control. The log is the proof that feedback is reversible.

### Brief
A sheet laid out as a cable.
- Header in capitals: FICTIONAL EXERCISE, precedence, time, FROM, TO, SUBJECT.
- Numbered paragraphs in this order: key judgement, evidence for, evidence against, confidence and reasons, gaps, next action.
- Every judgement ends with the evidence IDs it rests on, as links.
- Machine-drafted text carries a violet "MACHINE DRAFT" stamp at the top of the sheet. If the text was generated ahead of time, the stamp reads "MACHINE DRAFT, PRECOMPUTED". The offline template version carries no stamp and says "Template brief" in the header.
- The analyst edits in place; edited passages show in `pencil`. "Approve brief" adds the analyst's initials and time at the foot and changes the stamp to "machine draft, approved".

### Controls
- **Buttons:** rectangular. Primary is `ink` ground with `sheet` text; secondary is a 1px `ink` outline. One primary per zone. Focus is a 3px `ink` outline offset by 2px.
- **Tabs:** `folder`-coloured tabs with a 1px `ink` edge; the active tab is `sheet` and joins the sheet below.
- **Form fields:** ruled boxes with the label inside the top-left. Input text is typed.

## Words

The voice is a registry clerk: exact, brief, unexcited.

- One name per thing, used everywhere: inbox, item, trace, finding, brief, analyst log. Evidence IDs follow one pattern, for example `E-014`.
- Buttons say what happens: "Exclude from assessment", "Restore", "Add record", "Draft brief", "Approve brief". The log line uses the same verb: "Excluded E-001 from assessment."
- The three counts are always called mentions, traced origins and unresolved links. Never "sources" on its own, never "confirmations".
- Repetition is described as reach, not corroboration: "22 mentions, 1 traced origin."
- The machine never states a verdict as fact and never calls anything malicious or coordinated from wording alone. It "suggests" and gives its reason.
- Unknowns are typed in brackets: "[underlying compromise not verified]". No empty cells, dashes or "N/A".
- Empty state: "Inbox empty. Load a case to begin."
- Waiting: a typed line saying what is being done, for example "Tracing references across 25 items."
- Errors say what failed and what to do. No apology.
- Times are shown as date-time groups, for example `121130Z DEC 26`.

## Motion

None. Every state change is instant, and the strike-and-retype marks carry the change. A calm screen makes the one thing that changes easy to see.

## Build order

1. Tokens, fonts and the banner. Remove Tailwind's default colours from the theme first so nobody can reach for them.
2. Question bar, inbox register and the item sheet.
3. Trace: slips, solid and dashed lines, reason slip.
4. Findings with the three counts and the strike-and-retype change mark.
5. Exclude, restore, add record, and the analyst log.
6. Brief.

Cut in this order if behind: carbon stack fan-out, tab styling, date-time group formatting, the cable header.

## Before you open a PR

- [ ] Only the six colours. No red, green or amber. No gradient, shadow, blur, rounded corner or animation.
- [ ] Record is black, machine is violet and dashed, analyst is blue pencil, with no crossover.
- [ ] Reliability, evidence, confidence and urgency are shown separately. No combined score.
- [ ] Mentions, traced origins and unresolved links are three separate counts.
- [ ] Every line in the trace explains itself when clicked.
- [ ] Excluded items are struck through, never removed, and can be restored.
- [ ] Unknowns are typed in brackets.
- [ ] FICTIONAL EXERCISE banner on every screen and on the brief.
- [ ] Works with wifi off, fonts included.
- [ ] Readable from three metres away in greyscale.
