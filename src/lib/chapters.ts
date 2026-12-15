/**
 * The Blades in the Dark SRD's chapters, in the order and groups of its own
 * table of contents at bladesinthedark.com. `slug` is the SRD page's own path
 * there, and our page's at `/rules/<slug>/`. The import (tools/srd-import.ts)
 * reads this list; the site reads it for navigation.
 */
export interface Chapter {
  readonly slug: string
  readonly group: string
}

export const GROUPS = ['The Basics', 'The Characters', 'The Crew', 'The Score', 'Downtime'] as const

const basics = [
  'basics',
  'core-system',
  'actions-attributes',
  'stress-trauma',
  'progress-clocks',
  'action-roll',
  'effect',
  'setting-position-effect',
  'consequences-harm',
  'resistance-armor',
  'fortune-roll',
  'gathering-information',
  'coin-stash',
  'faction-game',
  'advancement',
]
const characters = ['characters', 'character-creation', 'character-playbook']
const crew = ['crew', 'crew-playbook']
const score = ['score', 'planning-engagement', 'teamwork']
const downtime = [
  'downtime',
  'payoff',
  'heat',
  'entanglements',
  'downtime-activities',
  'vice',
  'downtime-activities-play',
  'magnitude',
  'rituals',
  'crafting',
]

export const CHAPTERS: readonly Chapter[] = [
  ...basics.map((slug) => ({ slug, group: 'The Basics' })),
  ...characters.map((slug) => ({ slug, group: 'The Characters' })),
  ...crew.map((slug) => ({ slug, group: 'The Crew' })),
  ...score.map((slug) => ({ slug, group: 'The Score' })),
  ...downtime.map((slug) => ({ slug, group: 'Downtime' })),
]

/** The SRD's own address for a chapter: every page cites it. */
export const srdUrl = (slug: string): string => `https://bladesinthedark.com/${slug}`
