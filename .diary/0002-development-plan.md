# 0002 - Proposed development stages

2026-12-24, UTC-06:00 | main at 6e3cce1 | Draft for discussion

This entry is the working roadmap. Only the requirements in 0001 are
confirmed. Later entries should identify which parts they change. The
order below reflects dependencies. Estimates can wait until scope is agreed.

## 0. Walk through real work with the owner

Describe one ordinary shift, one mistake and one end-of-month report.
Identify who records, sees, changes, approves and exports each item.
Ask what the organization uses today and what would make it switch.
Collect a blank report or a fictional example of the required output.

Use these fictional cases until the owner supplies examples.

- A food pantry volunteer submits 90 minutes for sorting donations.
  A coordinator requests a correction to 75 minutes. The volunteer revises
  it and a coordinator approves it. The monthly report counts 75 once.
- A cleanup organizer records a two-hour event for ten attendees. One left
  after an hour. The organization skips review and calls attendees
  "neighbors". The event contributes 19 hours. Decide whether group entry
  belongs in the first release or serves as a future customization test.

**Finish when** the owner agrees on a primary workflow, a contrasting case,
the first report, release boundaries and the meaning of "customizable".
The owner approves the plan before application development begins.

## 1. Define the rules and the customization options

Sketch the screens and write a permission table for each action and team.
Decide how users join and leave, what happens to past records, whether
self-approval is allowed, and how disputes and corrections are handled.
Define the time unit, rounding, reporting time zone, overlapping entries,
date boundaries and which states count toward each total.

For every feature, document its default, who can change it, how to undo
the change, and its effect on records already saved. Proposed division:

| Who | Examples of changes | How to check it |
| --- | --- | --- |
| Organization admin | Logo, colors, labels, languages, form fields, categories, approval rules, report columns | Configure two organizations without editing source |
| Host operator | Sign-in methods, mail, storage, backups, deployment settings | Restore a fresh installation from documented settings and backup |
| Developer | New pages, integrations, workflows, alternate designs | Follow a documented example and rerun compatibility tests |

Start with useful defaults. Keep display labels separate from stable field
identifiers. Retire fields without losing past answers. Preview and validate
settings before applying them. Define who can grant permissions and enforce
those permissions even if a screen or form changes. Keep secrets out of
exported settings. Document how to modify source where no setting exists.

**Finish when** both examples can be explained using the same rules, every
requested change has an identified path, and the owner can see which
changes require code. Record any feature deferred from the first release.

## 2. Establish a self-hosted foundation

Choose a stack by comparing installation effort, contributor familiarity,
maintenance, accessibility, upgrade support and expected organization size.
Agree on a license and contribution process before inviting contributions.
Pick one supported installation method and document its requirements.
Decide whether installations need to work without external services.

Build the smallest installable system with first-admin setup, sign-in,
account recovery, permissions, persistent storage and schema upgrades.
Define the organization boundary before storing member information. Use
synthetic data to test isolation, backup and recovery from the outset.

**Finish when** a second person can install from the instructions, create
two users with different access, verify access restrictions and restore
their data on a clean host.

## 3. Deliver one complete hours workflow

Implement the agreed flow from member setup through entry, review if
required, correction, personal totals and the first downloadable report.
Include the configuration needed by this flow from the beginning.
Keep a history of who changed a record and why. Test authorization on
the server, phone layouts, keyboard use, empty states and failed submissions.

**Finish when** the primary walkthrough passes, duplicate submissions do
not inflate totals, unauthorized users cannot read or change records,
and the on-screen and exported totals reconcile after a correction.

## 4. Prove customization with a second organization

Set up the contrasting organization from the same release. Exercise the
agreed branding, terminology, forms, permissions, review paths and reports.
Document default values, examples, preview, reset and settings migration.
Try a policy change with submissions still pending. Specify which rules
apply to them and preserve previously approved totals.

Build one documented developer customization against a real need before
committing to a general plugin system. Decide how extensions are trusted,
versioned and tested if they are included.

**Finish when** both configurations pass their acceptance tests after an
upgrade. An admin can undo a settings change without losing hours. A
developer can reproduce the example from public documentation.

## 5. Pilot and rehearse operations

Test with representative users on a fresh host. Rehearse import if needed,
export, backup, restore, upgrade, failed upgrade recovery and account
removal. Review data collection, retention, log contents, access controls,
accessibility, mobile usability and performance at expected volume.
Resolve data protection requirements before a pilot with real records.

**Finish when** someone outside the project can run the system using the
operator guide, verify totals after recovery, and complete the core tasks
without coaching. Resolve release-blocking failures and record known limits.

## 6. Publish and maintain the first supported release

Prepare the README, screenshots with fictional data, installation and
upgrade guides, admin and developer examples, license, contribution guide,
code of conduct, private security reporting route, issue templates,
changelog, support expectations and versioning policy. Keep the diary
current throughout. Provide concise audience-specific guides for users.

**Finish when** a clean checkout of the release passes automated checks,
an independent install and upgrade succeed, and a new contributor can
make and test a small customization by following the guide. Review public
files for accidental private data before publishing.

## Handoff

This entry adds planning documentation only. No implementation or runtime
tests. Next, resolve the discovery questions, then record the revised scope
and any approval in a new entry. Avoid choosing a framework before knowing
the hosting target and who will maintain it.
