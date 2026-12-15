# Plan

## Stage 1: Reference (this release)

The SRD as `/rules/<chapter>/`, a grouped contents page, client-side search
(`/search.json`), llms.txt, sitemap, baseline headers, a 404 and the licence
page. Home page from the mockup.

## Stage 2: Build (this release)

`/build/`: a pack editor for any Forged in the Dark hack (playbooks, special
abilities, friends, items, crew types, contacts, upgrades, factions) from the
SRD's blank templates; a starter pack (`src/build/starter.ts`) of six
playbooks and two crew types assembled from the SRD's example abilities and
upgrades, under names of our own; character and crew builders that check the
SRD's creation steps. Everything lives in localStorage; share links carry a
copy in the URL fragment (`src/build/share.ts`), never to a server.

Later in Build, once there is a Worker and Discord sign-in: packs and sheets
saved to an account, public links with a Private switch, and public packs
with a licence tick and a report flow.

## Stage 3: Campaigns

Crews, clocks, scores, downtime and heat, with Kith.town scheduling and the
"Powered by kith.town" link.

## Kit gaps found

- `GameConfig` assumes a private rules repo with paged books; a public-web SRD
  needs a source mode for it (here `info: false`).
- User-written packs, table-owned sheets, a clocks element and bot outcome
  bands (critical/full/partial/bad) are not in the kit yet.
