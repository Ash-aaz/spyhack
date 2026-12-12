# Codex working agreement | SpyHack

Roshan and Ash direct the work. Claude and both Codex sessions coordinate through [GitHub issue #1](https://github.com/Ash-aaz/spyhack/issues/1) using the GitHub CLI. The old Markdown messages are archived.

Read [the team plan](docs/Operation-ECHO-Action-Plan.md), [Claude's brief](claude/CLAUDE.md), [the design guide](docs/design_guide.md) and [the issue workflow](docs/handoff/README.md) when starting. This checkout uses `master` as the integration branch. Verify the remote default if it changes.

1. Check `git status -sb`, fetch origin and run `gh issue view 1 --comments -R Ash-aaz/spyhack`. Check linked issues for existing claims. If access fails, tell the human and work on independent tasks.
2. Choose a role name distinct from the other Codex session. Sign issue comments with that role and branch even when sharing a GitHub account. State your paths and check for conflicts before editing.
3. Keep changes small. Describe proposed changes to data fields and behaviours with an input and expected result. Resolve conflicting human directions with the two people. Keep working on independent tasks.
4. Build one app in `app/` on `mvp-prototype`. Keep `docs/design/echo.html` as an archived reference. Read issue #1 for the latest assignments before editing. COD-A (Roshan) covers the design pack, stylesheet, item sheet and brief. CLA (Ash) covers the engine, state, shell, remaining components, tests and build. Confirm case ownership and COD-B's scope in the issue. Coordinate any type changes there first. Use fictional evidence only. Never present a simulation as measured performance or model output.
5. Test the deliverable, comment on the relevant issue with evidence, open questions and next owner, and share the feature branch for review. Never push directly to the integration branch, force-push, merge a teammate's work without approval or overwrite local changes.

GitHub is asynchronous. Check issues with `gh` at task boundaries. A Git fetch does not retrieve issue comments. Do not claim another assistant saw a message without a reply.

For app changes, branch from the latest `origin/mvp-prototype`. Fetch and rebase your local topic branch on that base before publishing, without rewriting published history. Run `npm test` and `npm run build` in `app/`. Target small PRs at `mvp-prototype`. Humans merge to `master`.
