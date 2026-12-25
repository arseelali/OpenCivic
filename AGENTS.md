# Working on OpenCivic

Start with [the diary index](.diary/INDEX.md), then read every numbered
entry in filename order before working. Then check
`git status --short --branch` and compare the latest handoff with the actual
checkout. If they disagree, investigate and record what you find.

The owner approved [the blueprint](.diary/0018-development-blueprint.md)
and v0.1 development in [0019](.diary/0019-plan-approval.md). For v0.2
follow [0028](.diary/0028-development-approval.md) and commit each
successfully tested milestone separately.
Use synthetic data for development. Publication and a live pilot are separate decisions.

## Design for different organizations

Keep school-specific terms, reporting periods and workflows configurable.
Check new defaults against both the school fundraiser and community pantry
examples in [0017](.diary/0017-organization-neutral-defaults.md). Each v0
installation serves one organization.

## Required project diary

- Maintain `.diary/INDEX.md` as a topic map, separate from the numbered
  entries. For each new entry, link it under every relevant broad topic,
  update the latest handoff, and flag decisions that replace older ones.
  Verify that every entry is indexed and every local link resolves.
- Keep one entry per Markdown file directly in `.diary/`. Use the next
  available four-digit number and a descriptive slug, such as
  `0004-review-workflow.md`. Check for numbering conflicts before merging.
- Record each meaningful discussion, decision, work session, investigation
  or failed attempt, including work that changes no code. Include entries
  with the changes they describe. Never leave a session without a handoff.
- Include date and time zone, starting revision, goal, owner instructions,
  assumptions, alternatives and rationale, actions and affected paths,
  checks and results, unresolved issues and the next concrete step.
  Note skipped checks and why. Include reproduction or recovery steps when relevant.
- Distinguish proposals from decisions. Correct or supersede earlier entries
  by reference in a new entry. Preserve history unless redaction is needed.
- Treat the diary as public. Use synthetic examples. Omit credentials,
  personal data, private correspondence and sensitive vulnerability details.
  Record the impact of any omission and a safe reference when available.
- Check that new entries appear in Git before handing off. Keep the diary
  self-contained enough to resume without chat history or external links.
