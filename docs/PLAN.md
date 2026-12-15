# Plan

## Stage 1: Reference (this release)

The SRD as `/rules/<chapter>/`, a grouped contents page, client-side search
(`/search.json`), llms.txt, sitemap, baseline headers, a 404 and the licence
page. Home page from the mockup. Build and Campaigns say "Coming soon".

## Stage 2: Build

A playbook and crew editor for any Forged in the Dark hack: users write their
own packs (playbooks, special abilities, items, crew types, upgrades) from the
SRD's blank templates. Sheets live in the browser first, then in an account.

## Stage 3: Campaigns

Crews, clocks, scores, downtime and heat, with Kith.town scheduling and the
"Powered by kith.town" link.

## Kit gaps found

- `GameConfig` assumes a private rules repo with paged books; a public-web SRD
  needs a source mode for it (here `info: false`).
- User-written packs, table-owned sheets, a clocks element and bot outcome
  bands (critical/full/partial/bad) are not in the kit yet.
