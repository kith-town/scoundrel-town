/**
 * The starter pack and the general crew upgrades, built from the SRD's own
 * example abilities and upgrades (CC BY 3.0). The playbook and crew type
 * names are ours: the SRD's templates are blank, and nothing here names a
 * Blades in the Dark playbook, crew, faction or place. The rules text is
 * read out of the imported SRD chapters, never typed here.
 */
import type { Action, CrewType, Entry, Item, Pack, Playbook, Upgrade } from './model'
import { headedEntries, termEntries } from './srd-entries'

export interface SrdSources {
  /** src/srd/character-playbook.md */
  characterPlaybook: string
  /** src/srd/crew-playbook.md */
  crewPlaybook: string
  /** src/srd/crew.md */
  crew: string
}

export const STARTER_ID = 'starter'

/** Upgrade boxes the SRD names for the upgrades that take more than one. */
const COSTS: Record<string, number> = { Cohort: 2, Hardened: 3, Composed: 3, Mastery: 4 }

const GENERAL_UPGRADES = [
  'Boat house',
  'Carriage House',
  'Cohort',
  'Hidden Lair',
  'Mastery',
  'Quality',
  'Quarters',
  'Secure Lair',
  'Training',
  'Vault',
  'Workshop',
] as const

function pick(entries: Map<string, string>, names: readonly string[]): Entry[] {
  return names.map((name) => {
    const text = entries.get(name)
    if (text === undefined) throw new Error(`The SRD has no entry named ${name}`)
    return { name, text }
  })
}

function upgrades(entries: Map<string, string>, names: readonly string[]): Upgrade[] {
  return pick(entries, names).map((entry) => ({ ...entry, cost: COSTS[entry.name] ?? 1 }))
}

/** The general upgrades every crew may take (SRD, Crew upgrade examples). */
export function generalUpgrades(sources: SrdSources): Upgrade[] {
  return upgrades(termEntries(sources.crew), GENERAL_UPGRADES)
}

const people = (names: readonly string[]): Entry[] => names.map((name) => ({ name, text: '' }))
const gear = (items: readonly [string, Item['load'], string][]): Item[] =>
  items.map(([name, load, text]) => ({ name, load, text }))

interface PlaybookSeed {
  name: string
  descriptor: string
  xpTrigger: string
  primary: Action
  secondary: Action
  abilities: readonly string[]
  friends: readonly string[]
  items: readonly [string, Item['load'], string][]
}

const PLAYBOOKS: readonly PlaybookSeed[] = [
  {
    name: 'Soldier',
    descriptor: 'A trained fighter who stands in front of the crew when it comes to blows.',
    xpTrigger: 'You addressed a challenge with violence or coercion.',
    primary: 'Skirmish',
    secondary: 'Command',
    abilities: [
      'Battleborn',
      'Bodyguard',
      'Leader',
      'Not to be trifled with',
      'Savage',
      'Tough as nails',
      'Mule',
    ],
    friends: ['A bounty hunter', 'A pugilist', 'A sentinel', 'An officer', 'A gang leader'],
    items: [
      ['Fine hand weapon', 1, 'Balanced, sharp, and well kept.'],
      ['Fine heavy weapon', 2, 'Hard to hide, harder to stop.'],
      ['War trophy', 0, 'Something taken from someone who lost.'],
      ['Field dressings', 1, 'Bandages, splints and a flask.'],
      ['Old medals', 0, 'From a war nobody thanks you for.'],
    ],
  },
  {
    name: 'Scout',
    descriptor: 'A tracker and sharpshooter who finds the target before it finds you.',
    xpTrigger: 'You addressed a challenge with tracking or violence.',
    primary: 'Hunt',
    secondary: 'Survey',
    abilities: ['Scout', 'Sharpshooter', 'Focused', 'Ambush', 'Shadow', 'Reflexes', 'Vengeful'],
    friends: ['A spy', 'A cold killer', 'An inspector', 'A beggar', 'An information broker'],
    items: [
      ['Fine scoped carbine', 2, 'Accurate at distances others only guess at.'],
      ['Field glasses', 1, 'Brass, oiled, and never lent.'],
      ['Hunting knife', 1, 'For the trail and for the end of it.'],
      ['Weathered cloak', 0, 'Blends into rooftops and rain.'],
      ['Snare wire', 0, 'For paths you want watched while you sleep.'],
    ],
  },
  {
    name: 'Artisan',
    descriptor: 'A tinkerer and chemist who builds, breaks and brews what the crew needs.',
    xpTrigger: 'You addressed a challenge with technical skill or mayhem.',
    primary: 'Tinker',
    secondary: 'Study',
    abilities: [
      'Alchemist',
      'Analyst',
      'Artificer',
      'Fortitude',
      'Saboteur',
      'Infiltrator',
      'Expertise',
    ],
    friends: ['A physicker', 'An apothecary', 'A locksmith', 'An archivist', 'A city clerk'],
    items: [
      ['Fine toolkit', 1, 'A roll of files, pliers and tiny drivers.'],
      ['Blasting charges', 2, 'Charges, fuses and the nerve to use them.'],
      ['Alchemical satchel', 1, 'Reagents, vials and a burner.'],
      ['Spare parts', 1, 'Springs, wire and gears that might be useful.'],
      ['Notebook of formulas', 0, 'Your own shorthand; nobody else can read it.'],
    ],
  },
  {
    name: 'Schemer',
    descriptor: 'A planner and talker who sees three moves ahead and knows who to call.',
    xpTrigger: 'You addressed a challenge with calculation or influence.',
    primary: 'Consort',
    secondary: 'Sway',
    abilities: [
      'Foresight',
      'Calculating',
      'Connected',
      'Mastermind',
      'Weaving the web',
      'Rook’s gambit',
      'Trust in me',
    ],
    friends: ['A noble', 'A city clerk', 'A tavern owner', 'An extortionist', 'A servant'],
    items: [
      ['Tailored coat', 0, 'Good enough for any room you need to enter.'],
      ['Forged papers', 0, 'A name, a history and a convincing seal.'],
      ['Ledger of favors', 1, 'Who owes whom, and how much.'],
      ['Hidden blade', 0, 'Small enough to forget it is there.'],
      ['Signet ring', 0, 'It opens doors it should not.'],
    ],
  },
  {
    name: 'Mystic',
    descriptor: 'An occultist who deals with spirits, wards and the strange powers of the world.',
    xpTrigger: 'You addressed a challenge with knowledge or occult powers.',
    primary: 'Attune',
    secondary: 'Study',
    abilities: [
      'Arcane mind',
      'Iron Will',
      'Ritual',
      'Strange methods',
      'Warded',
      'Supernatural Ward',
      'Arcane fighter',
    ],
    friends: [
      'A priestess',
      'An archivist',
      'A supernatural entity',
      'A physicker',
      'An occultist',
    ],
    items: [
      ['Fine arcane implements', 1, 'Chalk, salt, bells and stranger things.'],
      ['Ward charms', 1, 'Strung on a cord, humming faintly.'],
      ['Book of rites', 1, 'Annotated in three different hands.'],
      ['Spirit lantern', 1, 'Its light shows what is not there.'],
      ['Ritual dagger', 1, 'Never used for anything as ordinary as a fight.'],
    ],
  },
  {
    name: 'Rogue',
    descriptor: 'A daring infiltrator and smooth liar who is never quite where you left them.',
    xpTrigger: 'You addressed a challenge with stealth, evasion or deception.',
    primary: 'Prowl',
    secondary: 'Finesse',
    abilities: [
      'Daredevil',
      'The Devil’s Footsteps',
      'Like looking into a mirror',
      'A little something on the side',
      'Mesmerism',
      'Subterfuge',
      'Vigorous',
    ],
    friends: [
      'A jail-bird',
      'A drug dealer',
      'A servant',
      'An information broker',
      'A gang leader',
    ],
    items: [
      ['Picks and shims', 0, 'Slim, quiet, and quick.'],
      ['Grapnel and line', 2, 'Rope, hooks and soft-soled boots.'],
      ['Reversible coat', 0, 'Two colours, two people.'],
      ['Smoke pellets', 1, 'Thrown down, and you are gone.'],
      ['Shuttered lantern', 1, 'Light only where you want it.'],
    ],
  },
]

interface CrewSeed {
  name: string
  descriptor: string
  xpTrigger: string
  startingUpgrades: readonly string[]
  operations: readonly string[]
  contacts: readonly string[]
  abilities: readonly string[]
  upgrades: readonly string[]
}

const CREW_TYPES: readonly CrewSeed[] = [
  {
    name: 'Outfit',
    descriptor: 'A hard crew that solves problems with force and fear.',
    xpTrigger: 'Execute a successful battle, extortion, sabotage or murder.',
    startingUpgrades: ['Training', 'Cohort'],
    operations: ['Extortion', 'Sabotage', 'Show of force', 'Murder', 'Ransom'],
    contacts: ['A gang boss', 'An arms dealer', 'A bounty hunter', 'A ward boss', 'A physicker'],
    abilities: [
      'Deadly',
      'Death veil',
      'Predators',
      'Fiends',
      'Forged in the fire',
      'War dogs',
      'All hands',
    ],
    upgrades: [
      'Hardened',
      'Elite Cohorts (specify type)',
      'Rigging',
      'Prison Contacts',
      'Composed',
    ],
  },
  {
    name: 'Network',
    descriptor: 'A quiet crew of thieves, spies and go-betweens who are never seen.',
    xpTrigger: 'Execute a successful burglary, espionage, robbery or smuggling job.',
    startingUpgrades: ['Hidden Lair', 'Training'],
    operations: ['Burglary', 'Espionage', 'Robbery', 'Smuggling contraband', 'Socialize'],
    contacts: ['A deal broker', 'A noble', 'A merchant', 'A collector', 'A dock worker'],
    abilities: [
      'No traces',
      'Patron',
      'Accord',
      'High society',
      'Second story',
      'Synchronized',
      'Just passing through',
    ],
    upgrades: [
      'Underground Maps and Passkeys',
      'Camouflage',
      'Rigging',
      'Prison Contacts',
      'Composed',
    ],
  },
]

export function starterPack(sources: SrdSources): Pack {
  const characterAbilities = headedEntries(sources.characterPlaybook)
  const crewAbilities = headedEntries(sources.crewPlaybook)
  const crewUpgrades = termEntries(sources.crewPlaybook)
  const playbooks: Playbook[] = PLAYBOOKS.map((seed) => ({
    id: `starter-${seed.name.toLowerCase()}`,
    name: seed.name,
    descriptor: seed.descriptor,
    xpTrigger: seed.xpTrigger,
    primary: seed.primary,
    secondary: seed.secondary,
    abilities: pick(characterAbilities, seed.abilities),
    friends: people(seed.friends),
    items: gear(seed.items),
  }))
  const crewTypes: CrewType[] = CREW_TYPES.map((seed) => ({
    id: `starter-${seed.name.toLowerCase()}`,
    name: seed.name,
    descriptor: seed.descriptor,
    xpTrigger: seed.xpTrigger,
    startingUpgrades: [...seed.startingUpgrades],
    operations: [...seed.operations],
    contacts: people(seed.contacts),
    abilities: pick(crewAbilities, seed.abilities),
    upgrades: upgrades(crewUpgrades, seed.upgrades),
  }))
  return {
    id: STARTER_ID,
    name: 'Starter pack',
    author: 'scoundrel.town',
    licence:
      'CC BY 3.0: special abilities and upgrades from the Blades in the Dark SRD by One Seven Design',
    notes:
      'Six playbooks and two crew types to try the builders with, assembled from the SRD’s example special abilities and upgrades. Copy it to make it your own.',
    heritages: [],
    backgrounds: [],
    playbooks,
    crewTypes,
    factions: [],
  }
}
