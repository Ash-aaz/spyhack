# Designing the ECHO registry

[Brief](BRIEF.md) / [Research](USER-RESEARCH.md) / [Storyboard](STORYBOARD.md) / [Offline walkthrough](echo.html)

This interaction specification applies the team's [visual guide](../design_guide.md). The guide owns the visual rules. This file defines the decisions, examples and state changes for the prototype.

## Cold War registry desk

Carbon paper makes the central argument visible. Ten copies occupy more space in the register, but the document behind them stays the same. An empty outlined slip acknowledges the unknown earlier source. Blue-pencil exclusions leave a record another officer can review. The final brief is a numbered cable.

We considered a full-width plotting map with a floating detail sheet. That implied geographic evidence and obscured the second finding during inspection. A fixed register, evidence sheet and two findings keep the question, source and consequence visible together.

```text
 FICTIONAL EXERCISE                                      FICTIONAL EXERCISE
+--------------------------------------------------------------------------+
| ECHO   Should we warn staff that the portal is compromised?     PRIORITY |
+----------------+-----------------------------------+---------------------+
| Inbox          | Trace    Item    Brief            | Findings            |
| 24 items       |                                   | Alleged compromise  |
| E-001  Press   | [earlier source not established]  | 22      1       1   |
| E-002  Press   |       |                           | supporting IDs      |
| E-003  Press   | E-001 stack - - - E-022 possible  | confidence and gap  |
| ...            |                                   |                     |
| E-023  Report  | Independent records               | Replacement portal  |
| E-024  Review  | E-023      E-024       E-025      |                     |
|                | Add 10 copies    Add record       | Analyst log         |
+----------------+-----------------------------------+---------------------+
```

Left-align the text. Target a 1280px laptop with a 270–300px register, a flexible centre and roughly 350px for findings. Use 8px spacing, 1px ink rules and square corners. The controls and evidence stay reachable on narrower screens through a single reading column.

| Role | Token | Usage |
| --- | --- | --- |
| Desk | #5C665C | Exercise bands with paper lettering |
| Folder | #D2BC8A | Register, tabs and carbon stack ground |
| Sheet | #EEEBE1 | Documents and findings |
| Ink | #161616 | Printed evidence, explicit citations and controls |
| Machine | #5A3E99 | Dashed proposed relationship on paper |
| Pencil | #1F56A6 | Initialled decisions, reasons and changes on paper |

Use IBM Plex Sans for forms, its condensed bold cut for stamps and Courier Prime for typed records and counts. Give the decision 26px, body 16px and counts 32px. Use explicit text, line style and position alongside colour. Follow the [WCAG 2.2 guidance](https://www.w3.org/TR/WCAG22/) for contrast, focus and keyboard access. No motion.

## Evidence model for this demonstration

| Records | What they can establish |
| --- | --- |
| E-001 | First article in the file. Its own source is unknown. |
| E-002 to E-021 | Three articles, twelve posts and five emails explicitly cite E-001. Group these twenty copies under it. |
| E-022 | Sixth email. Similar wording alone leaves its relationship unresolved. It counts as a mention. |
| E-023 | An independent service desk record documents receipt of replacement messages. |
| E-024 | A review finds insufficient evidence to confirm a compromise. This does not rule one out. |
| E-025 | The late statement establishes that no replacement was authorised. It says nothing about a breach. |
| E-026 to E-035 | Ten optional exercise copies, each citing E-001. |

**Shared MVP case.** The action plan has 25 base items. Load 24 and hold E-025 for the reveal. Split the 21 repetitions into 20 explicit copies and one unresolved echo to demonstrate why similar wording is insufficient. The ten extra copies are a separate experiment. Counts describe records in this file, never the total number of independent sources in the world.

## Behaviour to preserve

- For the allegation the starting counts are 22 mentions, 1 traced origin and 1 unresolved link. Adding copies changes 22 to 32. The gap, confidence and brief stay unchanged.
- For the replacement messages use the independent case records. E-023 establishes receipt. E-025 changes the finding from authorisation unknown to unauthorised. The review E-024 only qualifies the allegation.
- Excluding E-001 leaves the historical trace intact. In the shared app, active mentions fall by one and traced origins fall to zero. Preserve one unresolved link and the independent records. Undo restores the original assessment. The archived HTML retains historical counts instead. See [the acceptance checks](ACCEPTANCE.md).
- Identify the author of each mark. Machine suggestions stay violet, original references stay black and analyst judgements stay blue. The template is clearly labelled. Evidence changes that affect the recommendation invalidate approval.
- Use the case data and a separate test answer key for any production implementation. This walkthrough encodes expected relationships and cannot measure a model.

## Review boundary

The prototype illustrates the design in plain HTML. It can be replaced by React Flow or a grouped list during implementation. It offers a single editable action, a sample analyst identity and a tab-local log. Production would need validated ingestion, an evidence model, permission controls, persistent revisions and real analyst evaluation.
