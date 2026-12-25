# 0005 - v0 membership, hours and evidence

2026-12-24, UTC-06:00 | main at 6e3cce1 | Stage 0, planning only

## Confirmed by the owner

- Support chapter and organization-wide officers. Officers have the same
  responsibilities within their respective scopes. No officer ranks.
- Accept chapter and organization-wide invitation codes for v0. A member
  cannot belong to multiple chapters simultaneously.
- Members can select an officer-created event or enter an activity manually.
  Include activity name, date, duration, description, optional supporting
  evidence and optional supervisor information. Document upload must work
  in v0 even though providing evidence is optional.
- Officers can submit and approve their own hours. This supersedes the
  recommendation against self-approval in 0004. Individual review remains.
- Hour goals or requirements are optional. Period and scope are open.
- The organization has yet to launch. There is no current tracking process
  or existing pain point to reproduce. No initial migration need identified.

The single named server operator and one organization per installation
from 0004 remain in scope. No custom role builder or officer hierarchy has
been approved. The full development plan still needs owner approval.

## Proposed stage updates and acceptance checks

1. Separate a person's home chapter from the records they can review.
   Chapter codes assign that chapter. An organization code prompts for
   one chapter. Neither code grants officer privileges. Confirm who may
   appoint officers, create codes and transfer members.
2. Plan private document storage alongside account setup. Specify permitted
   formats, size limits, access checks, deletion and backup recovery.
3. Test both submission paths with and without attachments. A member joins
   North, selects a fundraiser and uploads a PDF for 90 minutes. Confirm
   that the member and authorized reviewers can retrieve the right file
   after sign-out and sign-in. A South-only officer cannot retrieve it
   even with the link. An organization-wide officer can review it. Show
   a clear retry option on failed upload and preserve the form contents.
   Never report an attachment as saved when the upload failed.
4. A North officer manually submits 30 minutes and explicitly approves
   their own record. Show the actor and self-approval in the history.
   After both approvals North has 120 minutes. Retrying either approval
   leaves the total unchanged. A regular member cannot self-approve.
   Test with goals off and with a sample goal enabled. Goal settings
   should not change approved time.
5. Rehearse a restore that retains evidence and its access restrictions.
   Use synthetic documents. Keep uploaded files and student details out
   of the public project diary. Document the workflow in release guides.

## Handoff

Checked the working tree and reviewed 0004. Only this planning entry was
added. The proposed example totals 90 + 30 = 120 minutes. No application
exists to test uploads or permissions yet. No commit or remote change.
Next confirm chapter assignment, officer appointments, evidence formats,
report needs and goal periods. Continue discovery before implementation.
