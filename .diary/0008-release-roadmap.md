# 0008 - Proposed release roadmap

2026-12-24, UTC-06:00 | main at 6e3cce1 | Draft awaiting owner approval

This roadmap refines 0002 using decisions in 0004 through 0007. The owner
confirmed the capabilities. Milestones and proposed defaults below are
for discussion. Treat v0 as a series of pilot milestones, with the first
usable hours workflow before the full event and customization experience.
Keep the public diary current at every stage as specified in AGENTS.md.

## 0. Finish discovery before writing code

Agree on the first report, participation by minors, retention and
removal rules, sign-in and recovery, event credit, ranking privacy and
which settings officers can change. Select a license, supported hosts
and technology stack with rationale. Sketch the main screens and review
the permissions table with the owner. Record plan approval explicitly.

## 1. Install and enroll

Deliver a Docker Compose setup using local storage. SQLite is a candidate.
Set up one named superuser, one organization, multiple chapters, chapter
codes and the four roles. Define settings and custom fields early so
labels and form assumptions do not become embedded throughout the app.

Exit test: Install on a clean host without a cloud account. Enroll two
chapters, rotate a code, verify the old code fails and prevent joining
two chapters. Test promotion, suspension, removal, recovery, chapter
boundaries and superuser transfer. Restore a backup on a second host.

## 2. Run the first volunteer-hours pilot

Start with manual entries, private document uploads, review, corrections,
self-approval controls, optional goals, personal totals and a first report.
Add the decision notification center and email delivery. Keep the saved
decision visible if delivery fails. Add event-linked submission in stage 3.

Exit test: Run the 120-minute example from 0005 with synthetic records.
Test approval and rejection notifications, invalid uploads and denied
access from another chapter. Reconcile reports after a correction.

## 3. Coordinate a fundraiser across chapters

Add event creation with optional details, calendar, RSVPs, attendance,
event-linked hours and individual and chapter rankings. Keep profile
privacy intact. Document rules for cancellation, waitlists if desired,
and attribution when volunteers help another chapter.

Exit test: Two chapters attend one event. Two people try for the last
place. One attendee leaves early. Count approved minutes once across
personal, chapter and organization reports. Hide rankings when disabled.

## 4. Complete customization and operator tools

Expose the full settings list from 0006, including terminology, themes,
custom CSS, registration and submission fields and feature switches.
Test inherited changes, data preservation and recovery from bad settings.
Include footer, Easter eggs, browser console credit and update notices.

Exit test: Configure two distinct installations without source changes.
Verify accessibility, private fields, retained attribution, muted notices
and offline login. Document a developer extension with a working example.

## 5. Validate v0 and prepare the first supported release

Run the school pilot with agreed privacy safeguards. Test mobile and
keyboard use, backup restoration with evidence, upgrades, recovery and
officer turnover. Publish installation, administration, contribution,
release and security reporting guides with fictional examples.

Exit test: An independent operator installs, upgrades and restores the
system using only the guides. A contributor can trace decisions through
the diary. Resolve blocking defects and agree on v1 support expectations.

## Beyond v0

Add optional S3-compatible file storage with R2, then evaluate the D1
integration from 0006 and full Workers deployment. Keep local use viable.
Consider broader member management such as onboarding, renewals, officer
handoffs, committees and announcements based on pilot feedback. Multiple
independent organizations per installation remains a future possibility.

## Handoff

Added 0007 and 0008 only. Compared the plan with the prior role, storage
and approval decisions. No application code, deployment, commit or remote
changes. Git still needs to track the planning files before collaborators
can see them. Next ask about attendance credit, deletion, ranking privacy
and reporting. Stay in discovery pending owner approval.
