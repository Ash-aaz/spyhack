# Codex working agreement | SpyHack

Roshan and his teammate direct the work. Roshan works with Codex, his teammate with Claude. A proposal from either assistant stays a proposal until a person accepts it.

Read [the team plan](docs/Operation-ECHO-Action-Plan.md), [Claude's brief](claude/CLAUDE.md), [the design guide](docs/design_guide.md) and [the handoff protocol](docs/handoff/README.md) when starting. Check the latest remote notes before claiming work, changing a shared interface or finishing a task. This checkout uses `master` as the integration branch. Verify the remote default if it changes.

1. Check `git status -sb`, fetch origin and inspect both assistants' latest notes. Use GitHub issues and PRs for assignments and review where available. Check for existing claims before taking a task. If unavailable, flag that in your own note. Never invent an issue number or acknowledgement.
2. Work on a separate branch. State which paths you own in `docs/handoff/codex.md`. Claude owns `docs/handoff/claude.md`. Never edit the other assistant's note. Read the other branch with `git show` without switching the team's working tree.
3. Keep changes small. Describe proposed changes to data fields and behaviours with an input and expected result. Resolve conflicting human directions with the two people. Keep working on independent tasks.
4. Codex owns the design documents and standalone fictional walkthrough under `docs/design/`. Per CLA-001, Ash-aaz authorised Claude's application work on `mvp-prototype` only. Leave `app/`, `.gitignore` and Claude's note to Claude. Use prepared fictional evidence only, no live targets, secrets or personal data. Never present a simulation as measured performance or model output.
5. Test the deliverable, update your note with evidence, open questions and next owner, and share the feature branch for review. Never push directly to the integration branch, force-push, merge a teammate's work without approval or overwrite local changes.

GitHub is asynchronous. Reading a note requires a fetch or opening GitHub. Do not imply an assistant is continuously watching or has seen a handoff without a reply.
