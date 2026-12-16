# AGENTS.md

For every coding agent. Instructions only: history is in git.

## What this is

scoundrel.town: rules, builders and campaigns for Forged in the Dark games, a
Kith.town site built on `kithtown`. Astro static output served as assets by
the `scoundrel-town` Worker. [`docs/PLAN.md`](docs/PLAN.md) has the stages.

## Never

- Never put "Blades in the Dark" in the site's name or a page title, never use
  the Blades or One Seven Design logos, and never imply endorsement.
- Never add Blades in the Dark content that is not in its SRD: none of its
  playbooks, crew types, factions, items, Duskwall or Doskvol, art or maps.
  The SRD is engine plus blank templates; packs are written by users. The one
  pack we ship, the starter pack (`src/build/starter.ts`), names playbooks and
  crew types of our own and quotes only the SRD's example abilities and
  upgrades, read out of `src/srd/`.
- Never hand-edit `src/srd/`: `bun run srd:import` writes it from the official
  SRD pages (cached in `cache/`, gitignored). Keep the CC BY 3.0 attribution
  in the footer and on `/license/`.

## Critical rules

- Top sections are Reference, Build, Campaigns.
- No needless scrolling (Jrvs): a page scrolls only when its content demands
  it; the footer sits in the flow at the foot of a short page, never fixed.
- Styling reads `--st-*` roles from `src/styles/global.css`: grey, dark grey,
  orange. Do NOT add features that were not requested; suggest them instead.

## Build & validation

```bash
bun install          # also installs the git hooks
bun run dev          # Astro dev server
bun run check        # every gate (gates.config.ts); CI runs the same
bun run check --fast # pre-push
bun run srd:import [--cached]
```

## Agent tooling

`.claude/settings.json` enables the `kithtown` Claude Code plugin from
kith-town/kith-town (shared agents, skills, hooks and baseline permissions);
`.claude/generated-paths` adds `src/srd/` to the files its hook keeps agents
from hand-editing.

## Before you push

Run `bun run check`, then `/code-review` in Claude Code until it passes, then
`bun review-stamp stamp pass`. CI's Review check fails any commit without a
passing stamp for its exact diff. Never stamp without the review.

## Merging

`main` needs the shared checks from [jrvs-works/ci](https://github.com/jrvs-works/ci):
Test, Audit and Review. Squash-merge only, conventional-commit titles with a
scope (`feat(rules):`, `fix(site):`, `ci:`). Deploy runs once CI is green on main.
