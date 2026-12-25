# OpenCivic development blueprint

Diary 0018 · 2026-12-24 UTC-06:00 · main at 6e3cce1 · Draft for owner review

OpenCivic is a free, self-hosted system for organizations to manage members,
events and volunteer time. The first useful release should let a volunteer
answer **“Did my hours count?”** and let an officer explain the answer.
The same release must work for a single local group and a network of chapters.

This draft consolidates [the project history](INDEX.md). It replaces the
proposed sequencing in 0002 and 0008 for review. The owner has not approved
implementation. Version numbers describe proposed checkpoints, with no
calendar commitments.

## 1. What the owner has decided

- One organization per installation. One home chapter per member at a time.
  Chapter codes are the only join codes. All chapters inherit organization
  settings. The operator has a personal account and is the sole superuser.
- Members log independent or event-based hours. Officers review individual
  submissions and may approve their own when enabled. Events can instead
  credit confirmed attendance automatically.
- Offer extensive, reversible configuration in the UI and document deeper
  changes for developers. Keep the official footer, console credit, Easter
  eggs and founder credit. Use the [MIT license](../LICENSE).
- Start with Docker Compose, a native installation path, SQLite and private
  local files. Include first-run setup, CSV imports, backup and restore.
  Keep external providers optional. Support a responsive, installable PWA.
- Build toward general organization management. Do not require school
  terminology, academic periods, attendance goals or fundraising workflows.

## 2. Proposed delivery sequence

Each checkpoint builds on the preceding one. Use synthetic records until
pilot privacy and retention decisions are settled. Each row includes a
demonstration that must pass before calling that checkpoint complete.

| Milestone | Deliver | Demonstrate |
| --- | --- | --- |
| v0.1 · Installation | Compose and native setup, wizard, first operator, sign-in, chapters, roles, settings, migrations and recovery | Install both ways. Finish setup once, rotate a chapter code, deny an old code, verify access boundaries and restore to a clean host. |
| v0.2 · First hours pilot | Member registration, manual hours, private uploads, review, corrections, self-approval setting, history, personal totals and basic CSV | Run the correction example below. Confirm a second chapter cannot see the entry or download its evidence. |
| v0.3 · Member management | Photos, transfers, status changes, removal, membership and hours imports, custom registration and submission fields | Preview an import with a bad row, fix it and retry without duplicates. Transfer a member and verify that previous officer access ends. |
| v0.4 · Events | Calendar, recurring occurrences, scoped events, RSVPs, optional capacity, location, description and deadline, attendance, QR and event hours | Two members compete for one place. Admit only one. Exercise both QR directions and both credit policies. Retry without double counting. |
| v0.5 · Communication | Chapter and organization announcements, in-app notifications, SMTP approval and rejection mail | Verify announcement audiences. Interrupt mail delivery, retain the decision in the app and retry delivery without repeating the decision. |
| v0.6 · Reports | Member PDF letters, CSV, Excel and PDF exports, date ranges, semesters, academic years, goals, membership requirements and rankings | Reconcile every format. Combine meeting attendance and hours in one optional requirement. Exclude opted-out names from individual rankings. |
| v0.7 · Customization | Finish theme, terminology, navigation, feature, form and developer controls | Configure both installations in section 7 from one build. Undo a theme change and retire a field without losing history. |
| v0.8 · Operator tools | Complete audit viewer, member-view troubleshooting, update notices, backup UI and operational guides | Test muted and offline updates, operator handover and restoration with private files. Attribute troubleshooting to the real operator. |
| v0.9 · Release candidate | Independent pilot, accessibility and permission reviews, upgrade rehearsal, contribution guides and public documentation | A new operator installs, upgrades and recovers without coaching. A new contributor can reproduce a customization using the guide. |
| v1.0 · Supported release | Tagged release, upgrade instructions, changelog, known limitations and maintenance policy | Resolve blockers, repeat both installation scenarios on the release candidate and publish only after release approval. |

Begin authorization, audit recording, theme variables, localization-ready
labels, accessibility, migrations, backup tests and documentation with
the first affected feature. The later milestones complete the interfaces.

## 3. Recommended architecture

Use one Node.js application with TypeScript, Express and server-rendered
EJS. Use browser JavaScript for interactions such as QR scanning, calendar
navigation and previews. This fits the owner's Express experience and
keeps installation simple. Django remains a credible alternative with more
built-in account management. Express requires explicit choices for sessions,
validation and migrations. Record and test those before accepting accounts.
See [the framework comparison](0010-technical-direction.md).

Group code by accounts, membership, hours, events, reporting, communication
and administration. Each module owns its rules. HTTP handlers, importers
and background jobs call the same operations. Keep database, storage,
clock and email dependencies replaceable. Use versioned migrations and
a persistent job table for retryable work. Start with one application
process and one persistent data directory. Measure contention during
concurrent check-ins before recommending deployment sizes.

### Proposed records and constraints

| Records | Relationships and behavior |
| --- | --- |
| Organization, chapter, invite | One settings owner, many chapters. A code enrolls a member in one chapter and never grants officer permissions. |
| Account, membership, role assignment | Separate account status from authority. Date membership periods, permit one current chapter and scope assignments to a chapter or the organization. |
| Event, occurrence, RSVP, attendance | A series has dated occurrences. Keep RSVP and attendance distinct. One attendance record per participant and occurrence. |
| Hour entry, revision, decision | Store integer minutes, service date, credited chapter and optional occurrence. Retain revisions and decision actor, time and reason. Count a single approved version. |
| Attachment, field definition, answer | Keep private file references in SQLite and contents on disk. Use stable field identifiers and retire old definitions. Preserve historical answers until scheduled disposal. |
| Period, requirement, ranking preference | Evaluate approved minutes and confirmed meetings for a defined period. Individual ranking participation is opt-in. |
| Announcement, notification, delivery | Keep audience, recipient and delivery state separate. A failed email cannot reverse approval. |
| Settings version, import batch, audit event | Record configuration changes, import source rows and sensitive actions. Keep operational records separate from the public diary. |

### One worked example

Maya has **12 h 30 min approved**. She submits 45 minutes for an event
under manual review. Her screen shows 45 minutes pending alongside the
unchanged approved total. If the request times out, look for that submission
before retrying. The officer requests a correction to 30 minutes. Maya
edits the same entry. Approval brings her total to **13 h**. Her letter,
officer export and history must agree. A repeated approval changes nothing.

For automatic credit, an officer confirms actual attendance and duration.
Use the same hour record for that occurrence, including after a repeated
scan. If a manual claim already exists, flag it for reconciliation before
adding credit. A change in policy must never recalculate old approvals.

## 4. Access and member lifecycle

These are the agreed authorities. Proposed details for unresolved cases
appear in section 9. Enforce scope on each read, change, export and file
download. Verify forbidden actions with direct requests as well as in the UI.

| Account | Authority |
| --- | --- |
| Member | Own profile, hours, private evidence and letters. RSVP, check in, request a transfer and choose ranking participation. |
| Chapter officer | Member actions plus review, events, attendance, chapter code rotation, profiles, reports, suspension and removal of ordinary members within their chapter. |
| Organization officer | Officer work across chapters, organization-wide events and appointment of chapter officers. |
| Superuser | Sensitive configuration, organization officer appointments, chapter creation, archiving and deletion, and audited troubleshooting. |

Register with full name, personal email, password, chapter code and any
configured fields. Explain that a school-issued address can expire.
Offer profile photos and SMTP recovery. Distinguish active, inactive,
suspended and alumni members. Archive leavers separately from permanent
removal. Preserve historical organization totals after removal.

Proposed controls include a one-time setup credential, established
password and session libraries, server validation, CSRF protection,
rate limits and revocable sessions. Keep uploaded evidence private.
Check content and size, generate storage names and reject unsupported
content with a useful retry. Cover PDF, DOCX, JPEG, PNG, WebP and other
tested common image formats. Publish the supported list and limits.
Keep the troubleshooting view read-only, visibly labeled and time-limited.
Log the operator, member, reason and actions in a private audit history.

## 5. Configuration and experience

Follow the [task-based design](0016-task-based-design.md) and
[QR decisions](0017-organization-neutral-defaults.md). The visual default
uses teal and evergreen, a device-aware theme, labeled actions, aligned
durations and restrained motion. The operator can change names, logo,
favicon, colors, fonts, login background, custom CSS, navigation and both
themes. Provide preview, reset and recovery from an unusable theme.

- **Members** see approved time, pending time and actionable corrections.
  Log hours offers event and independent paths equally. Hide the choice
  if events are disabled. Show check-in only when applicable.
- **Officers** retain their personal view and get a review queue with
  visible scope. Keep evidence beside the decision on wide screens.
  On a phone, return to the same item and filter after viewing details.
- **Operators** see setting defaults, inherited values and consequences.
  Keep host paths and initial secrets outside the editable UI. Support
  independent switches for events, uploads, goals, self-approval and
  leaderboards. Prevent disabled features from blocking required forms.
- **Developers** get examples for adding a field type, a report or a
  storage provider. Defer a general plugin system until a concrete need
  exists. Keep executable templates outside the settings editor.

Support text, dropdown, checkbox, date and file fields. Apply terminology
to forms, reports, letters and emails. Use a collapsible desktop sidebar,
tablet detail navigation and labeled mobile tabs. Target WCAG 2.2 AA.
Distinguish unsent, pending and confirmed work during network interruption.
Do not cache private evidence in the PWA for offline use.

## 6. Operations and releases

The setup wizard creates the operator, organization, time zone and first
chapter. For one team, hide unnecessary chapter selectors. Test sign-in
and SMTP recovery before inviting members. Document local operator recovery
when SMTP is unavailable.

Back up a consistent copy of database records, evidence, settings and
schema version. Document which secrets the host must restore separately.
Verify a backup in an isolated destination before replacing live data.
Before upgrading, take a backup and test the migration. On failure,
restore the matching application version and data together.

Propose a daily server-side stable-release check. Never delay login.
Show the operator a banner with versions, release notes and upgrade guide.
Allow muting a release, muting all notices or disabling network checks.
Keep installation manual. Record update and restoration tests for each
supported installation method.

## 7. Acceptance and pilot

Use the same build, two clean installations and synthetic data.

| School network | Community pantry |
| --- | --- |
| Two chapters labeled schools. Members scan an event code at a fundraiser. | One team with coordinators. An officer scans individual codes at pickup. |
| Credit a recurring event, an early departure and independent work. | Record manual attendance without a camera and an independent grocery run. |
| Verify semester totals before and after a transfer. | Verify monthly totals with goals off, then disable events and retain history. |

For each feature, test state transitions and permissions, then exercise
the complete user path. Include stale reviews, simultaneous approvals,
timeouts, denied downloads, broken uploads, repeated imports and revoked
access. Check narrow and wide screens, keyboard navigation, visible focus,
zoom, long translated labels, reduced motion and dark mode. Test actual
camera and installation behavior on mobile devices before release.

Release blockers include unauthorized disclosure, duplicated or missing
time, an unrecoverable upgrade, and a core task inaccessible to a pilot
participant. Record results and limits. These are planned checks only.

## 8. Community and future scope

Keep the README, installation guide, administrator handbook, contributor
setup, conduct guidelines, issue templates, private security reporting
route and changelog current. Require diary entries and an updated topic
index with changes. Propose a CI check for coverage and broken links.
Keep private member records out of examples and public issues.

Credit Arseel Ali as founder on the About page. Plan an official website,
documentation and resettable demo using fictional data. Invite maintainers
through a documented review and release process.

After v0, consider PostgreSQL, S3-compatible uploads including R2, D1 and
eventual Workers deployment. Verify each independently. Email verification,
Google and Microsoft sign-in, committees, elections, renewals and multiple
organizations per installation remain future possibilities.

## 9. Decisions for review

The following are recommendations. Record corrections and approval in a
new entry. Approval of the plan does not authorize publication or real data.

| Decision | Recommended starting rule |
| --- | --- |
| Framework | TypeScript, Node.js, Express and EJS as one application. |
| Transfers | An organization officer approves moves. Keep credit with the chapter on the service date. End old chapter privileges on transfer. |
| Officer settings | Reserve installation and organization defaults for the superuser. Officers manage scoped operations and announcements. |
| QR and time | A scan records check-in. Officer confirmation establishes actual minutes. Default to manual review, with automatic credit configurable. |
| Removal | Preserve de-identified historical totals. Define deletion of personal data, files, audit details and backup copies before enabling permanent removal. |
| Pilot | Confirm who may participate, whether minors are involved, necessary fields, retention periods, responsible operator and expected usage before using real data. |

## 10. Diary handoff

The owner requested continuation of planning. Reviewed entries 0001–0017
and the working tree. Added this blueprint to the diary, linked it from
README.md and updated INDEX.md. The earlier numbering varied between
drafts. This sequence prioritizes an end-to-end hours pilot before broader
management features. The first cohort uses synthetic data so planning
does not depend on live school records.

Verified all 18 entries are indexed, 30 local link targets exist and all
10 milestone rows are present. The corrected total is 780 minutes (13 h).
Git reported only line-ending warnings during the diff check. No application
or runtime tests exist. No commit, push or deployment. Next obtain the
owner's plan decision. Until then, do not scaffold or install dependencies.
