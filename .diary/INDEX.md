# OpenCivic diary index

**v0.3 development** — [Blueprint][18] · [Latest handoff][45]

Start here to locate the history of a question. Read all numbered entries
in order before working. Later owner decisions supersede earlier proposals.
This index is a navigation file. Record new work in its own numbered entry,
then update this map and the handoff link. See [agent instructions](../AGENTS.md).

## Find a topic

The [consolidated blueprint][18] covers every topic below. Start with
section 2 for milestones, 3 for data and architecture, 4 for permissions,
5 for design, 6–8 for operations and release checks, and 9 for open decisions.

| Topic | Relevant entries in reading order |
| --- | --- |
| v0.3 · Membership integration, upgrade and recovery verification | [0045][45] |
| v0.3 · Removal, recovery and historical totals | [0044][44] |
| v0.3 · Operator CSV and Excel imports | [0043][43] |
| v0.3 · Conditional registration and hour fields | [0042][42] |
| v0.3 · Chapter requests, manual moves and service credit | [0041][41] |
| v0.3 · Member statuses, suspension and alumni access | [0040][40] |
| v0.3 · Private profiles, photos and account security | [0039][39] |
| v0.3 approval, profile privacy, status, transfers, removal and imports | [0038 owner decisions][38] |
| v0.3 member management, photos, status, transfers, custom fields, imports and removal | [0037 proposed checkpoints and open policies][37] |
| Feature completion, accessibility and final UI/UX review before the release candidate | [0037 sequencing][37] |
| v0.2 workspace redesign, interaction and browser verification | [0036 updated portal][36] |
| Draft and pending deletion, evidence, review notes, audit history and exports | [0036 removal and privacy rules][36] |
| v0.2.7 | [0035 Organization hour policies, warnings and end-to-end verification][35] |
| v0.2.6 | [0034 Member decision notices and scoped CSV exports][34] |
| v0.2.5 | [0033 Appeal escalation and approval revocation][33] |
| v0.2.4 | [0032 Scoped review and reasoned adjustments][32] |
| v0.2.3 | [0031 Private evidence and snapshot recovery][31] |
| v0.2.2 manual submissions, drafts, categories and migration | [0030 manual hours][30] |
| Dashboard, navigation, migration and personal totals | [0029 member dashboard][29], [0036 history and tools][36] |
| v0.2 authorization, milestones and Git checkpoints | [0028 development approval][28] |
| v0.2 submission policy, officer permissions, evidence, appeals, privacy and CSV | [0026 hours workflow][26], [0027 edits, appeals, warnings and autosave][27] |
| v0.1 checkpoint and v0.2 hours pilot | [0025 scope and discussion][25] |
| Windows Docker and SMTP verification | [0023 manual steps and pass criteria][23], [0024 owner results and recovery updates][24] |
| Officer roles, ownership, settings, SMTP, recovery, migration and CI | [0022 v0.1 foundation and outstanding checks][22] |
| First working build, setup, sign-in, chapters, recovery and tests | [0020 implementation and local verification][20] |
| Development authorization and Git checkpoints | [0019 plan approval][19], [0021 first build checkpoint][21] |
| Password rules, confirmation and visibility controls | [0020 accounts][20], [0021 registration and sign-in][21], [0024 current policy and notifications][24] |
| Project goals, repository and diary | [0001 brief][1], [0003 original handoff][3], [0007 broader vision][7], [0010 index requirement][10], [0017 organization-neutral defaults][17] |
| Roadmap and release scope | [0002 original stages][2], [0004 school pilot][4], [0008 release plan][8], [0009 revisions][9], [0010 installation and imports][10], [0018 consolidated milestones][18], [0037 feature sequence][37] |
| Roles, chapters and access issues | [0004 operator][4], [0005 officer scope][5], [0006 hierarchy and codes][6], [0007 promotion and removal][7], [0009 transfers and member view][9], [0036 role and invite dialogs][36] |
| Registration, accounts and privacy | [0006 profile access][6], [0009 personal email and alumni][9], [0010 login and recovery][10], [0037 profile and access proposals][37] |
| Hours, evidence and approval rules | [0004 correction example][4], [0005 uploads and self-approval][5], [0006 file types][6], [0009 attendance credit][9] |
| Events, announcements and notifications | [0007 RSVPs, calendar and email][7], [0009 recurring events, QR and announcements][9], [0017 QR modes and logging hours][17] |
| Reports, goals and rankings | [0005 optional goals][5], [0007 ranking types][7], [0009 exports, opt-in and retention][9] |
| Branding, forms and user interface | [0002 customization approach][2], [0006 themes, fields and footer][6], [0007 console credit][7], [0010 mobile and PWA][10], [0015 visual concepts][15], [0036 palette and typography][36] |
| Member home, check-in, review queue and accessibility | [0009 attendance and credit][9], [0015 concept sheet][15], [0016 interaction decisions and tests][16], [0017 confirmed design choices][17] |
| Hosting, storage and recovery | [0006 R2 and D1 feasibility][6], [0007 Docker and timing][7], [0008 restore tests][8], [0010 SQLite, native install and backups][10] |
| Releases, updates and open source | [0002 release checklist][2], [0007 update banner][7], [0008 pilot][8], [0010 licensing and website][10] |
| Licensing, attribution and governance | [0006 official branding][6], [0010 license options][10], [0011 openness and governance][11], [0012 MIT decision][12], [0013 copyright notice][13] |
| Founder and contributor recognition | [0014 MIT notice, README and future About page][14] |
| Framework and architecture | [0006 storage options][6], [0010 Express and Django comparison][10] |

## Decisions easy to miss

- [0037][37] moves the final design pass to the gap between v0.8 and
  v0.9. Continue feature work using the current interface as a baseline.

- [0036][36] replaces the visual defaults from [0016][16] and [0017][17].
  Deletion is distinct from withdrawal. Private notes have author controls.

- [0027][27] brings basic in-app approval and rejection notices into v0.2.
  Daily limits and potential duplicates do not block submission.

- [0017][17] uses two separate installations to check that one release
  works for both a school fundraiser and a community pantry.

- [0006][6] replaces organization-wide invite codes with chapter-only codes.
  Organization-wide officers remain.
- [0005][5] allows officer self-approval. [0009][9] makes attendance
  credit configurable and moves announcements into v0.
- [0007][7] defers R2 and D1. [0010][10] confirms SQLite as the default.
- [0009][9] requires individual leaderboard opt-in and retaining historical
  totals. [0038][38] sets a recovery window followed by erasure.

[1]: 0001-project-brief.md
[2]: 0002-development-plan.md
[3]: 0003-planning-handoff.md
[4]: 0004-multi-school-fundraiser.md
[5]: 0005-v0-workflow.md
[6]: 0006-customization-access-and-storage.md
[7]: 0007-organization-management.md
[8]: 0008-release-roadmap.md
[9]: 0009-membership-and-reporting.md
[10]: 0010-technical-direction.md
[11]: 0011-openness-and-governance.md
[12]: 0012-mit-license.md
[13]: 0013-copyright-notice.md
[14]: 0014-founder-credit.md
[15]: 0015-member-home-concepts.md
[16]: 0016-task-based-design.md
[17]: 0017-organization-neutral-defaults.md
[18]: 0018-development-blueprint.md
[19]: 0019-plan-approval.md
[20]: 0020-first-development-build.md
[21]: 0021-password-feedback.md
[22]: 0022-officers-and-recovery.md
[23]: 0023-manual-verification.md
[24]: 0024-recovery-updates.md
[25]: 0025-hours-pilot.md
[26]: 0026-hours-workflow.md
[27]: 0027-review-policies.md
[28]: 0028-development-approval.md
[29]: 0029-member-dashboard.md
[30]: 0030-manual-hours.md
[31]: 0031-private-evidence.md
[32]: 0032-review.md
[33]: 0033-appeals.md
[34]: 0034-notices-and-csv.md
[35]: 0035-hour-policy.md
[36]: 0036-workspace-redesign.md
[37]: 0037-feature-sequence-and-membership.md
[45]: 0045-membership-7.md
[44]: 0044-membership-6.md
[43]: 0043-membership-5.md
[42]: 0042-membership-4.md
[41]: 0041-membership-3.md
[40]: 0040-membership-2.md
[39]: 0039-membership-1.md
[38]: 0038-membership-approval.md
