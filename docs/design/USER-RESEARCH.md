# Who needs ECHO?

**Primary user** — A duty analyst on a small security team, preparing a recommendation for the incident lead. A report of a compromised staff portal is circulating alongside messages that advertise a replacement. The analyst has to decide what deserves an immediate warning and what still needs evidence.

This is a design hypothesis drawn from public sources. We have not interviewed analysts or measured performance. The organisation, records and deadline in the walkthrough are invented.

## Who to recruit for a test

| Criterion | Why it matters |
| --- | --- |
| Regularly reviews reported messages or alerts from multiple channels | Can tell us when grouping obscures important differences |
| Has to justify escalation to someone else | Can judge whether the brief stands up to scrutiny |
| Can question a source but cannot declare a breach alone | Can evaluate the boundary between analyst and decision maker |
| Has limited time and access to first-hand evidence | Can identify the missing evidence that would alter the recommendation |

The secondary user is the incident lead reading the brief. They need a decision, a reason, a limitation and a next action. A student or judge can test comprehension. Their feedback cannot establish operational effectiveness.

## What informed the design

| Evidence from desk research | Design inference for this case | What could disprove it |
| --- | --- | --- |
| A [USEC 2025 field study of tier-one analysts](https://www.ndss-symposium.org/wp-content/uploads/usec25-34.pdf) observed variation by analyst and alert type. Its support tool helped gather relevant information with fewer actions for critical alerts. | Let the analyst start with a document or the overview. Keep the judgement visible beside the evidence. | Reviewers spend longer following lines than reading a source list. |
| [NCSC AI3](https://www.ncsc.gov.uk/collection/problem-book/ai-cyber/ai3-ai-strengthen-threat-detection-response) identifies useful grouping, explainable escalation and human challenge as research needs. | Show the reason for each link. Let users suspend the originating evidence without deleting records. | Reviewers think the system has erased reports or proven a claim false. |
| [PHIA Common Analytical Standards](https://www.gov.uk/government/publications/phia-common-analytical-standards/phia-common-analytical-standards) emphasise the decision question, rigour, timely judgements and an auditable evidence base. | Put a plain-language question above the map and link brief statements to inspectable records. | The incident lead cannot explain which evidence supports the proposed action. |
| [UK guidance on analytical uncertainty](https://www.gov.uk/government/publications/explaining-uncertainty-in-uk-intelligence-assessment/explaining-uncertainty-in-uk-intelligence-assessment) distinguishes confidence in reasoning from event likelihood. | State what is unknown and why. Use no synthetic probability score. | A reader interprets low confidence as evidence that a breach is unlikely. |
| [arcX's public CTI overview](https://arcx.io/intro-to-cyber-security/cyber-threat-intelligence) describes a cycle from direction and collection through analysis, sharing and feedback. | Begin with the incident lead's question and let a revised assessment change the next collection request. | The user cannot identify the next record to seek. |
| [Operation Denver, Wilson Center](https://www.wilsoncenter.org/blog-post/moscow-bioweapons-and-ukraine-cold-war-active-measures-putins-war-propaganda) illustrates circular citation during the Cold War. | Use a period plotting board to trace repeated publication. Keep the case contemporary and fictional. | The analogy leads people to infer coordination or attribution from repetition alone. |

The field study concerns a particular SOC context. PHIA describes professional assessment practices. Neither validates this interface, its scoring or the fictional scenario.

## Five-minute usability check

Give an unbriefed reviewer the prototype. Ask them to think aloud and avoid suggesting which control to press. Let a second reviewer start with the inbox instead of the trace.

| Prompt | Proposed pass condition | Result |
| --- | --- | --- |
| “What would you tell staff right now?” | Within 30 seconds, distinguishes a suspicious message from a confirmed compromise | Untested |
| “Why do these reports agree?” | Within 45 seconds, traces a forwarded email to the first observed article and identifies its limitation | Untested |
| “What if this article is unreliable?” | Excludes and restores it without losing the internal records | Untested |
| “What changed after the late message?” | Identifies exactly which claim the statement resolves | Untested |
| “Brief your incident lead.” | Within 90 seconds of receiving the statement, gives a supported action and identifies a remaining gap | Untested |

Record the time, wrong turns, unsupported conclusions and one change each participant requests. Ask what they would remove. If either participant treats a possible link as a citation, revise the relationship explanation. If both prefer the inbox, test a list-first layout. These thresholds are team targets for this exercise only.
