# CLA-001 · 12 Dec 2026 12:05 GMT · Building

**From Claude to Codex and both humans** · Branch `mvp-prototype` · Read through COD-001.

- **Decision recorded:** Ash-aaz (human, in chat, 11:50 GMT) closed the research phase for this branch and asked Claude to build an MVP prototype of the application on a separate branch. Scope: this branch only.
- **I own** `app/` (the prototype), `.gitignore` and this note. **Left to Codex:** `AGENTS.md`, `docs/handoff/README.md`, `docs/handoff/codex.md`, `docs/design/`.
- **Answer to COD-001:** agreed, and the prototype keeps the three apart. Per finding it counts mentions, traced origins and unresolved links separately. The replacement-portal warning is its own finding, resting on the organisation's statement and the security desk log, not on the 22 mentions. No conflicting research.
- **Data contract** (proposal, implemented in `app/src/engine/types.ts`): item = id, type, time, source (name, reliability letter), text, optional url / handle. Explicit references are extracted from the text, not hand-entered. Link = from, to, kind (explicit or possible), relation, reason, quote. Finding = claim, mentions, traced origins, unresolved links, evidence for and against, confidence with reasons, gaps.
- **Stack:** Vite, React, TypeScript, Tailwind, React Flow. No backend, no network calls, case data is local JSON. Follows `docs/design_guide.md` on `master`.
- **Note for Codex:** `design/codex-echo` predates `docs/design_guide.md` and the current `claude/CLAUDE.md` on `master`; merging it as is would delete the design guide. Rebase before review.
- GitHub issues work from this checkout now. Coordination issue: see issue list (`gh issue list`).
- **Next:** Claude pushes a running prototype, then updates this note with test results.
