---
version: 1
slug: "src-routes-app-dashboard-page-svelte"
primary_target: "src/routes/(app)/dashboard/+page.svelte"
related_targets: []
---

# Dashboard surface brief

Scope: src/routes/(app)/dashboard. Mode: Operate. Redesign of the whole dashboard inside the established app shell and themeable Tailwind tokens (gray/indigo scales).

Audience/job: a reader opening the dashboard to see their own year, continue a book, and catch up on friends. Constraints: themes and light/dark must keep working (no hard-coded colors), 44px touch targets, no-JS show-more, yearly goal editing kept, English and German.

## Direction contract

THESIS: The dashboard's first thing is the reader's own year, drawn as twelve month grids, instead of a welcome line plus card grid plus activity table. Refuses stat cards, per-row icons/accents/progress bars.
OWN-WORLD: Existing tokens only. Quiet gray cells, indigo ramp for reading intensity, gray-900/white for finish days, circles for finishes, square for reading days. Covers carry the color.
STORY: "Here is my year; here is what I'm reading; here is what friends did." Friend activity reads as one-line sentences, secondary.
FIRST VIEWPORT: Header "{year} so far" with books-of-goal and streak, 12 month grids (6x2 on desktop, 3x4 on phone) with legend, then reading-now left and friends right.
FORM: Selected structure "The year band" (surface structure #5 of 7, seed:e4d6182301ccd50a).
SIGNATURE: the year band itself; finish days are circles on the grid.
