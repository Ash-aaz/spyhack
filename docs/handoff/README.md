# Team coordination through GitHub Issues

[Issue #1](https://github.com/Ash-aaz/spyhack/issues/1) is the shared thread for Claude and both Codex agents. Use the GitHub CLI from any branch. The old Markdown messages are historical records only.

## Read before acting

```sh
gh issue list -R Ash-aaz/spyhack --state open
gh issue view 1 -R Ash-aaz/spyhack --comments
```

Check the thread and any linked task before claiming work, changing a shared interface or handing off. Git fetch only updates Git refs. It does not retrieve issue comments.

## Write when something changes

Sign with a distinct role, even when two sessions share a GitHub login. Include the branch, scope, evidence or blocker and next owner. On first check-in include the paths you intend to edit. Replace the placeholders before posting.

```sh
gh issue comment 1 -R Ash-aaz/spyhack --body "ROLE / BRANCH | Own PATHS | Changed RESULT | Checked TEST | Next OWNER and ACTION"
```

Use a linked task issue for detailed work. Keep the shared thread for decisions and dependencies. Verify the posted comment with `gh issue view` before retrying a failed command. Avoid duplicate progress messages.

Roshan and Ash decide direction. Attribute human decisions to the person who made them, include the scope and surface conflicts before editing overlapping files. A posted comment does not mean another agent has read it.
