/**
 * Build's data: game packs (the playbooks, crew types and factions a table
 * plays with), and the characters and crews made from them. The rules these
 * check (four action dots, no rating above 2, two upgrade boxes, a crew's
 * starting coin and tier) come from the SRD's Character Creation and Crew
 * Creation chapters. Everything here is plain data, so it saves to
 * localStorage and travels in a share link unchanged.
 */

export const ATTRIBUTES = [
  { name: 'Insight', actions: ['Hunt', 'Study', 'Survey', 'Tinker'] },
  { name: 'Prowess', actions: ['Finesse', 'Prowl', 'Skirmish', 'Wreck'] },
  { name: 'Resolve', actions: ['Attune', 'Command', 'Consort', 'Sway'] },
] as const

export type Action = (typeof ATTRIBUTES)[number]['actions'][number]

export const ACTIONS: readonly Action[] = ATTRIBUTES.flatMap((attribute) => attribute.actions)

/** The SRD's vices (Character Creation, Choose your vice). */
export const VICES = [
  'Faith',
  'Gambling',
  'Luxury',
  'Obligation',
  'Pleasure',
  'Stupor',
  'Weird',
] as const

/** The SRD's initial reputations (Crew Creation); a crew may write its own. */
export const REPUTATIONS = [
  'Ambitious',
  'Brutal',
  'Daring',
  'Honorable',
  'Professional',
  'Savvy',
  'Subtle',
  'Strange',
] as const

/** Dots a new character adds to their playbook's three (Character Creation). */
export const CREATION_DOTS = 4
/** No action starts above this rating (Character Creation). */
export const CREATION_MAX = 2
/** Upgrade boxes a new crew adds to its type's starting upgrades (Crew Creation). */
export const CREATION_UPGRADE_BOXES = 2

export interface Entry {
  name: string
  text: string
}

export interface Item extends Entry {
  /** Load: 0 for an item in italics, 2 for one with two linked boxes. */
  load: 0 | 1 | 2
}

export interface Upgrade extends Entry {
  /** Upgrade boxes it takes to unlock. */
  cost: number
}

export interface Playbook {
  id: string
  name: string
  descriptor: string
  xpTrigger: string
  primary: Action
  secondary: Action
  abilities: Entry[]
  friends: Entry[]
  items: Item[]
}

export interface CrewType {
  id: string
  name: string
  descriptor: string
  xpTrigger: string
  startingUpgrades: string[]
  operations: string[]
  contacts: Entry[]
  abilities: Entry[]
  upgrades: Upgrade[]
}

export interface Faction {
  id: string
  name: string
  tier: number
  hold: 'weak' | 'strong'
  notes: string
}

export interface Pack {
  id: string
  name: string
  author: string
  /** The licence the author claims for the content, in their own words. */
  licence: string
  notes: string
  heritages: string[]
  backgrounds: string[]
  playbooks: Playbook[]
  crewTypes: CrewType[]
  factions: Faction[]
}

export interface Character {
  id: string
  packId: string
  playbookId: string
  name: string
  alias: string
  look: string
  heritage: string
  heritageDetail: string
  background: string
  backgroundDetail: string
  /** Every action's rating, the playbook's three starting dots included. */
  actions: Record<Action, number>
  ability: string
  friend: string
  rival: string
  vice: string
  viceDetail: string
  purveyor: string
}

export interface Crew {
  id: string
  packId: string
  crewTypeId: string
  name: string
  reputation: string
  lair: string
  huntingGrounds: string
  operation: string
  ability: string
  /** The two upgrade boxes chosen at creation, by upgrade name. */
  upgrades: string[]
  contact: string
}

export function newId(): string {
  return crypto.randomUUID()
}

export function blankPack(): Pack {
  return {
    id: newId(),
    name: 'Untitled pack',
    author: '',
    licence: '',
    notes: '',
    heritages: [],
    backgrounds: [],
    playbooks: [],
    crewTypes: [],
    factions: [],
  }
}

export function blankPlaybook(): Playbook {
  return {
    id: newId(),
    name: 'New playbook',
    descriptor: '',
    xpTrigger: '',
    primary: 'Hunt',
    secondary: 'Study',
    abilities: [],
    friends: [],
    items: [],
  }
}

export function blankCrewType(): CrewType {
  return {
    id: newId(),
    name: 'New crew type',
    descriptor: '',
    xpTrigger: '',
    startingUpgrades: [],
    operations: [],
    contacts: [],
    abilities: [],
    upgrades: [],
  }
}

export function blankFaction(): Faction {
  return { id: newId(), name: 'New faction', tier: 0, hold: 'strong', notes: '' }
}

/** The action ratings a playbook starts with: 2 in its primary, 1 in its secondary. */
export function startingActions(playbook: Playbook): Record<Action, number> {
  const actions = Object.fromEntries(ACTIONS.map((action) => [action, 0])) as Record<Action, number>
  actions[playbook.primary] = 2
  actions[playbook.secondary] += 1
  return actions
}

export function blankCharacter(pack: Pack, playbook: Playbook): Character {
  return {
    id: newId(),
    packId: pack.id,
    playbookId: playbook.id,
    name: '',
    alias: '',
    look: '',
    heritage: '',
    heritageDetail: '',
    background: '',
    backgroundDetail: '',
    actions: startingActions(playbook),
    ability: playbook.abilities[0]?.name ?? '',
    friend: '',
    rival: '',
    vice: '',
    viceDetail: '',
    purveyor: '',
  }
}

export function blankCrew(pack: Pack, crewType: CrewType): Crew {
  return {
    id: newId(),
    packId: pack.id,
    crewTypeId: crewType.id,
    name: '',
    reputation: '',
    lair: '',
    huntingGrounds: '',
    operation: '',
    ability: crewType.abilities[0]?.name ?? '',
    upgrades: [],
    contact: '',
  }
}

/** One creation step's verdict: `ok` false says what is still missing. */
export interface Check {
  step: string
  ok: boolean
  note: string
}

export function dotsAdded(character: Character, playbook: Playbook): number {
  const start = startingActions(playbook)
  return ACTIONS.reduce((sum, action) => sum + character.actions[action] - start[action], 0)
}

export function checkCharacter(character: Character, playbook: Playbook): Check[] {
  const added = dotsAdded(character, playbook)
  const start = startingActions(playbook)
  const over = ACTIONS.filter((action) => character.actions[action] > CREATION_MAX)
  const below = ACTIONS.filter((action) => character.actions[action] < start[action])
  return [
    { step: 'Heritage', ok: character.heritage.trim() !== '', note: 'Choose a heritage.' },
    { step: 'Background', ok: character.background.trim() !== '', note: 'Choose a background.' },
    {
      step: 'Action dots',
      ok: added === CREATION_DOTS && over.length === 0 && below.length === 0,
      note:
        over.length > 0
          ? `No action starts above ${CREATION_MAX}: ${over.join(', ')}.`
          : below.length > 0
            ? `Keep the playbook's starting dots: ${below.join(', ')}.`
            : `Add ${CREATION_DOTS} dots (${added} so far).`,
    },
    {
      step: 'Special ability',
      ok: playbook.abilities.some((ability) => ability.name === character.ability),
      note: 'Choose a special ability from the playbook.',
    },
    {
      step: 'Friend and rival',
      ok:
        character.friend.trim() !== '' &&
        character.rival.trim() !== '' &&
        character.friend !== character.rival,
      note: 'Choose one close friend and a different rival.',
    },
    {
      step: 'Vice',
      ok: (VICES as readonly string[]).includes(character.vice) && character.purveyor.trim() !== '',
      note: 'Choose a vice and name your purveyor.',
    },
    { step: 'Name', ok: character.name.trim() !== '', note: 'Record a name.' },
  ]
}

/** What an upgrade costs, from the crew type's own list or the SRD's general ones. */
export function upgradeCost(name: string, crewType: CrewType, general: readonly Upgrade[]): number {
  return (
    (
      crewType.upgrades.find((upgrade) => upgrade.name === name) ??
      general.find((upgrade) => upgrade.name === name)
    )?.cost ?? 1
  )
}

export function upgradeBoxes(crew: Crew, crewType: CrewType, general: readonly Upgrade[]): number {
  return crew.upgrades.reduce((sum, name) => sum + upgradeCost(name, crewType, general), 0)
}

export function checkCrew(crew: Crew, crewType: CrewType, general: readonly Upgrade[]): Check[] {
  const boxes = upgradeBoxes(crew, crewType, general)
  return [
    {
      step: 'Reputation',
      ok: crew.reputation.trim() !== '',
      note: 'Choose an initial reputation.',
    },
    { step: 'Lair', ok: crew.lair.trim() !== '', note: 'Say where the crew makes its lair.' },
    {
      step: 'Hunting grounds',
      ok: crew.huntingGrounds.trim() !== '' && crewType.operations.includes(crew.operation),
      note: 'Describe your hunting grounds and pick their operation type.',
    },
    {
      step: 'Special ability',
      ok: crewType.abilities.some((ability) => ability.name === crew.ability),
      note: 'Choose a special ability from the crew type.',
    },
    {
      step: 'Upgrades',
      ok: boxes === CREATION_UPGRADE_BOXES,
      note: `Fill ${CREATION_UPGRADE_BOXES} upgrade boxes (${boxes} so far).`,
    },
    {
      step: 'Favorite contact',
      ok: crewType.contacts.some((contact) => contact.name === crew.contact),
      note: 'Choose a favorite contact.',
    },
    { step: 'Name', ok: crew.name.trim() !== '', note: 'Name the crew.' },
  ]
}

/** What a pack still needs before a table can build from it. */
export function checkPack(pack: Pack): string[] {
  const problems: string[] = []
  if (pack.playbooks.length === 0 && pack.crewTypes.length === 0)
    problems.push('Add a playbook or a crew type.')
  for (const playbook of pack.playbooks) {
    if (playbook.primary === playbook.secondary)
      problems.push(`${playbook.name}: the primary and secondary actions must differ.`)
    if (playbook.abilities.length === 0)
      problems.push(`${playbook.name}: add at least one special ability.`)
    if (playbook.friends.length < 2)
      problems.push(`${playbook.name}: list at least two friends or rivals.`)
  }
  for (const crewType of pack.crewTypes) {
    if (crewType.abilities.length === 0)
      problems.push(`${crewType.name}: add at least one special ability.`)
    if (crewType.operations.length === 0)
      problems.push(`${crewType.name}: list its favored operations.`)
    if (crewType.contacts.length === 0)
      problems.push(`${crewType.name}: list at least one contact.`)
  }
  return problems
}

// Share links and localStorage are untrusted: everything read back from them
// goes through these, which keep only well-formed fields and fill the rest
// from the blank defaults, so a hand-edited link can't break a page.

type Loose = Record<string, unknown>
const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null
const str = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback
const num = (value: unknown, fallback: number, min: number, max: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback
const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
    : []
const objects = (value: unknown): Loose[] => (Array.isArray(value) ? value.filter(isObject) : [])
const action = (value: unknown, fallback: Action): Action =>
  (ACTIONS as readonly unknown[]).includes(value) ? (value as Action) : fallback
const entry = (value: Loose): Entry => ({ name: str(value.name), text: str(value.text) })

function asPlaybook(value: Loose): Playbook {
  return {
    id: str(value.id, newId()),
    name: str(value.name),
    descriptor: str(value.descriptor),
    xpTrigger: str(value.xpTrigger),
    primary: action(value.primary, 'Hunt'),
    secondary: action(value.secondary, 'Study'),
    abilities: objects(value.abilities).map(entry),
    friends: objects(value.friends).map(entry),
    items: objects(value.items).map((item) => ({
      ...entry(item),
      load: num(item.load, 1, 0, 2) as Item['load'],
    })),
  }
}

function asCrewType(value: Loose): CrewType {
  return {
    id: str(value.id, newId()),
    name: str(value.name),
    descriptor: str(value.descriptor),
    xpTrigger: str(value.xpTrigger),
    startingUpgrades: strings(value.startingUpgrades),
    operations: strings(value.operations),
    contacts: objects(value.contacts).map(entry),
    abilities: objects(value.abilities).map(entry),
    upgrades: objects(value.upgrades).map((upgrade) => ({
      ...entry(upgrade),
      cost: num(upgrade.cost, 1, 1, 4),
    })),
  }
}

/** Reads a value that claims to be a pack; undefined for anything without an id and name. */
export function asPack(value: unknown): Pack | undefined {
  if (!isObject(value) || typeof value.id !== 'string' || typeof value.name !== 'string')
    return undefined
  return {
    id: value.id,
    name: value.name,
    author: str(value.author),
    licence: str(value.licence),
    notes: str(value.notes),
    heritages: strings(value.heritages),
    backgrounds: strings(value.backgrounds),
    playbooks: objects(value.playbooks).map(asPlaybook),
    crewTypes: objects(value.crewTypes).map(asCrewType),
    factions: objects(value.factions).map((faction) => ({
      id: str(faction.id, newId()),
      name: str(faction.name),
      tier: num(faction.tier, 0, 0, 6),
      hold: faction.hold === 'weak' ? 'weak' : 'strong',
      notes: str(faction.notes),
    })),
  }
}

export function asCharacter(value: unknown): Character | undefined {
  if (!isObject(value) || typeof value.id !== 'string') return undefined
  const ratings = isObject(value.actions) ? value.actions : {}
  return {
    id: value.id,
    packId: str(value.packId),
    playbookId: str(value.playbookId),
    name: str(value.name),
    alias: str(value.alias),
    look: str(value.look),
    heritage: str(value.heritage),
    heritageDetail: str(value.heritageDetail),
    background: str(value.background),
    backgroundDetail: str(value.backgroundDetail),
    actions: Object.fromEntries(
      ACTIONS.map((name) => [name, num(ratings[name], 0, 0, 4)]),
    ) as Record<Action, number>,
    ability: str(value.ability),
    friend: str(value.friend),
    rival: str(value.rival),
    vice: str(value.vice),
    viceDetail: str(value.viceDetail),
    purveyor: str(value.purveyor),
  }
}

export function asCrew(value: unknown): Crew | undefined {
  if (!isObject(value) || typeof value.id !== 'string') return undefined
  return {
    id: value.id,
    packId: str(value.packId),
    crewTypeId: str(value.crewTypeId),
    name: str(value.name),
    reputation: str(value.reputation),
    lair: str(value.lair),
    huntingGrounds: str(value.huntingGrounds),
    operation: str(value.operation),
    ability: str(value.ability),
    upgrades: strings(value.upgrades),
    contact: str(value.contact),
  }
}
