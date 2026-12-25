# 0015 - Visual identity and member home

2026-12-24, UTC-06:00 | main at 6e3cce1 | Stage 0, visual exploration

Owner agreed to discuss visual identity. No design chosen. Used the
frontend-design skill and made a static [comparison sheet](../docs/design/member-home-concepts.svg).
The fictional member is Maya from North Chapter. Each screen includes a
bake sale, QR check-in, 12 h 30 min approved out of 20 h, an hour pending,
navigation and the official footer. The open circle with a check mark is
a proposed placeholder, replaceable by an organization logo.

- A prioritizes check-in at the next shift. Deep teal #005F59, ink
  #123B38, mint #DCF1E9 and yellow #FFCF62.
- B leads with the week and selected event. Violet #473099, ink #282042,
  lavender #EDE8FF and coral #D06545.
- C leads with approved time and activity. Navy #163559, ink #172E48,
  pale blue #E5EFFF and white #FFFFFF.

The sheet uses Segoe UI with Arial fallback, left-aligned headings and
right-aligned time values. Consider A when check-in is open and C otherwise.
If events or goals are disabled, remove those controls and show the remaining
tasks without empty panels. The comparison focuses on mobile members.
Officer review, desktop layouts and dark mode remain open.

Added the SVG and this entry and updated INDEX.md. Parsed the SVG as XML
and counted 80 text elements. No local SVG renderer was found among
Inkscape, resvg and ImageMagick. No rendered preview inspection or runtime
testing. No application code. Next ask which layout, palette and identity
the owner prefers. Stay in planning.
