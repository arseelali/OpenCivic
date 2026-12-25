# 0016 - Member home and officer review decisions

2026-12-24, UTC-06:00 | main at 6e3cce1 | Design planning

The owner delegated routine UX decisions using the web-ui-ux skill.
These are working design defaults, not owner approval to implement.
Reviewed the skill, relevant references and 0015. Retain the earlier
concept sheet as exploration. This entry replaces the 15-question survey.

## Decisions

- Use A's teal, white and mint with yellow for timely actions. Pair an
  open circle and check with the OpenCivic wordmark. Show the local
  organization identity first inside the app. Use system sans-serif,
  aligned tabular durations, modest 8px corners and labeled controls.
  Follow device theme with a personal override. Use short transitions
  for changed states and respect reduced motion.
- Use C's hour history on Home with a stable Log hours action. Show
  approved and pending time separately. Bring a requested correction
  beside the entry with the reason. Reserve A's live check-in prompt
  for eligible events during check-in. Keep B's calendar in Events.
  A calendar-first home wastes space between fundraisers.
- One account and navigation system. Officers retain their personal
  hours and get a separate Review queue with chapter scope always visible.
  Show member, event, date, duration and evidence with individual decisions.
  On desktop use a collapsible sidebar and adjacent record detail. On
  tablets collapse navigation and open detail separately when space is
  limited. On phones use Home, Events, Hours, More and add Review for
  officers. Restore the filter, scroll position and focus on return.
- Retain feature and layout settings. Defer personal draggable dashboards
  and a command palette until repeated tasks justify them. Start with
  scoped search in review and member lists.

## First usability test after implementation

Maya has 12 h 30 min approved. She logs 45 minutes for a bake sale under
manual review. Simulate a timeout. Preserve input, check for an existing
submission and avoid a duplicate. Once confirmed, show 45 min pending.
An officer requests a correction to 30 minutes. Maya edits the same
record. After approval the total is 13 h. Verify the history, private
evidence and scope. Test conflicting reviews. Keep automatic attendance
credit separate so nobody has to log the same attendance twice.

Repeat with a keyboard, narrow phone, tablet, desktop, long chapter labels,
200% text, disabled events, a first-time member and reduced motion.
Target WCAG 2.2 AA. The skill's contrast checker verified flat pairs
teal/white 7.55, ink/yellow 8.40, ink/white 12.29 and mint/ink 10.42
to one using 0015's colors. No rendered UI or participant tests took place.

## Handoff

Updated this diary and its index only. No implementation. Clarify who
scans whose QR code and how often members log work outside events.
These affect which screen leads at the venue and in the entry form.
