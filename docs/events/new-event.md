# Launching a new event

An event page, its play page and its QR come from one config entry in [`apps/website/src/data/events/index.ts`](../../apps/website/src/data/events/index.ts).

1. **Logo:** add it as `apps/website/src/assets/events/<slug>-<year>.svg` (or `.png`), transparent background, and import it with `?inline`.
2. **Config:** add an entry to `events`. The slug ends in the year (`fest-2027`); `deck` is a deck slug from `@whocards/decks` (add the deck there first if it is new); `brand` colors the page, `qr` styles the code. The build fails on a bad entry and says which field.
3. **Check:** `pnpm --filter website dev`, then open `/events/<slug>`, `/events/<slug>/play` and `/events/<slug>/qr.svg`. `pnpm --filter website test src/lib/events` scans every event's QR at poster size and at 150 px; keep it green after picking QR colors.
4. **Print:** after the deploy, download `https://whocards.cc/events/<slug>/qr.svg` (vector, for the printer) or `qr.png` (2048 px). The QR opens the event page tagged `utm_source=poster&utm_medium=qr&utm_campaign=<slug>`.

Other links handed out for the event (emails, socials) get their own UTM tags with `eventUtmUrl(site, slug, source, medium)`, e.g. `?utm_source=newsletter&utm_medium=email&utm_campaign=<slug>`.

Hajnalig (`/events/hajnalig`, `/events/hajnalig/2025`) stays bespoke: its yearly editions and Hungarian landing predate the template.
