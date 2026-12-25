# 0038 - Member management authorization, privacy, transfer and import policies
2026-12-25 UTC-06:00 | main at c7535b0 | Owner requested separate tested checkpoints per 0038

Owner approved 0037 and requested development after a planning commit.
Confirmed all 22 recommendations with the following refinements.

Members edit name, optional bio and photo, and change personal email or
password with password confirmation. Scoped officers edit profiles and
initiate recovery but never set passwords. Photos are optional or off,
never mandatory. Use unique membership IDs with configurable prefix.
Inactive and alumni have read-only history and future letters. Suspension
ends sessions and blocks login with required reason and optional expiry.
Bulk status changes need confirmation.

Join code transfer requests require organization officer or operator
approval and remove chapter privileges. Manual moves by those same roles
may explicitly retain chapter officer authority. Original chapter keeps
pending reviews. Custom registration and hour fields include ordering,
required, visibility, retirement and conditions. Operator CSV and Excel
imports support audited approved history. Removal defaults to 30 days
for recovery then erase identifying data and files, retaining anonymous
totals. Existing backup copies require separate retention management.

Checked clean base plus expected 0037 and index. Diary only, no runtime
tests. Next implement profiles with synthetic data. No push or pilot.
