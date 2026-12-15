/**
 * A campaign is one crew playing one pack: the crew's running sheet, the
 * table's clocks, its status with the pack's factions, and a log of scores
 * and downtime. The numbers come from the SRD: 12 rep fills the tracker (one
 * less per turf), heat rolls over into a wanted level at 9, status runs -3 to
 * +3, a lair holds 4 coin (8, then 16, with a vault), clocks have 4, 6 or 8
 * segments (or more for a long-term project).
 */
import { type Crew, type Faction, newId } from '../build/model'

export const PLANS = ['Assault', 'Deception', 'Stealth', 'Occult', 'Social', 'Transport'] as const
export const CLOCK_KINDS = [
  'Danger',
  'Racing',
  'Linked',
  'Mission',
  'Tug-of-war',
  'Long-term project',
  'Faction',
] as const
export const CLOCK_SIZES = [4, 6, 8, 10, 12] as const
export const STATUS_LEVELS: Record<number, string> = {
  3: 'Allies',
  2: 'Friendly',
  1: 'Helpful',
  0: 'Neutral',
  [-1]: 'Interfering',
  [-2]: 'Hostile',
  [-3]: 'War',
}
export const HEAT_LIMIT = 9
export const REP_LIMIT = 12
export const MAX_TIER = 4
export const MAX_WANTED = 4
export const COIN_CAPACITIES = [4, 8, 16] as const

export interface Clock {
  id: string
  name: string
  kind: string
  segments: number
  filled: number
  /** Kept out of a link shared with the table. */
  gmOnly: boolean
}

export interface Cohort {
  id: string
  name: string
  kind: 'gang' | 'expert'
  type: string
  notes: string
}

export interface Score {
  id: string
  kind: 'score'
  title: string
  plan: string
  detail: string
  engagement: string
  rep: number
  coin: number
  heat: number
  entanglement: string
  notes: string
}

export interface Downtime {
  id: string
  kind: 'downtime'
  title: string
  notes: string
}

export type LogEntry = Score | Downtime

export interface Campaign {
  id: string
  name: string
  packId: string
  crewId: string
  tier: number
  hold: 'weak' | 'strong'
  rep: number
  turf: number
  heat: number
  wanted: number
  coin: number
  coinCapacity: number
  cohorts: Cohort[]
  clocks: Clock[]
  /** Status with each faction, by faction id; missing means neutral. */
  status: Record<string, number>
  /** Factions this campaign adds beside the pack's own. */
  factions: Faction[]
  log: LogEntry[]
  notes: string
}

/** A new campaign starts where Crew Creation leaves a crew: Tier 0, strong hold, 0 rep, 2 coin. */
export function newCampaign(crew: Crew): Campaign {
  return {
    id: newId(),
    name: crew.name ? `${crew.name}` : 'New campaign',
    packId: crew.packId,
    crewId: crew.id,
    tier: 0,
    hold: 'strong',
    rep: 0,
    turf: 0,
    heat: 0,
    wanted: 0,
    coin: 2,
    coinCapacity: crew.upgrades.includes('Vault') ? 8 : 4,
    cohorts: [],
    clocks: [],
    status: {},
    factions: [],
    log: [],
    notes: '',
  }
}

export function newClock(): Clock {
  return { id: newId(), name: 'New clock', kind: 'Danger', segments: 4, filled: 0, gmOnly: false }
}

export function newScore(): Score {
  return {
    id: newId(),
    kind: 'score',
    title: '',
    plan: 'Stealth',
    detail: '',
    engagement: '',
    rep: 0,
    coin: 0,
    heat: 0,
    entanglement: '',
    notes: '',
  }
}

export function repLimit(campaign: Campaign): number {
  return Math.max(0, REP_LIMIT - campaign.turf)
}

/**
 * What a score's payoff does to the crew (SRD, Payoff and Heat): rep up to the
 * tracker's limit, coin up to the lair's capacity (the rest is spent or shared),
 * heat that rolls over into a wanted level at 9. Returns the coin over capacity.
 */
export function applyScore(campaign: Campaign, score: Score): { excessCoin: number } {
  campaign.rep = Math.min(repLimit(campaign), campaign.rep + Math.max(0, score.rep))
  const coin = campaign.coin + Math.max(0, score.coin)
  campaign.coin = Math.min(campaign.coinCapacity, coin)
  let heat = campaign.heat + Math.max(0, score.heat)
  while (heat >= HEAT_LIMIT && campaign.wanted < MAX_WANTED) {
    heat -= HEAT_LIMIT
    campaign.wanted += 1
  }
  campaign.heat = Math.min(heat, HEAT_LIMIT - 1)
  return { excessCoin: coin - campaign.coin }
}

/** The SRD's heat for a score: by exposure, plus its listed additions. */
export function scoreHeat(options: {
  exposure: 0 | 2 | 4 | 6
  highProfile: boolean
  hostileTurf: boolean
  atWar: boolean
  killing: boolean
}): number {
  return (
    options.exposure +
    (options.highProfile ? 1 : 0) +
    (options.hostileTurf ? 1 : 0) +
    (options.atWar ? 1 : 0) +
    (options.killing ? 2 : 0)
  )
}

export function atWar(campaign: Campaign): boolean {
  return Object.values(campaign.status).some((status) => status <= -3)
}

/** Strips what the table shouldn't see: GM-only clocks. */
export function forTable(campaign: Campaign): Campaign {
  return { ...campaign, clocks: campaign.clocks.filter((clock) => !clock.gmOnly) }
}

type Loose = Record<string, unknown>
const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null
const str = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback
const int = (value: unknown, fallback: number, min: number, max: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback
const objects = (value: unknown): Loose[] => (Array.isArray(value) ? value.filter(isObject) : [])

/** Reads a stored or shared campaign back, filling what is missing from the defaults. */
export function asCampaign(value: unknown): Campaign | undefined {
  if (!isObject(value) || typeof value.id !== 'string') return undefined
  const status = isObject(value.status) ? value.status : {}
  const coinCapacity = int(value.coinCapacity, 4, 4, 16)
  return {
    id: value.id,
    name: str(value.name),
    packId: str(value.packId),
    crewId: str(value.crewId),
    tier: int(value.tier, 0, 0, MAX_TIER),
    hold: value.hold === 'weak' ? 'weak' : 'strong',
    rep: int(value.rep, 0, 0, REP_LIMIT),
    turf: int(value.turf, 0, 0, 6),
    heat: int(value.heat, 0, 0, HEAT_LIMIT - 1),
    wanted: int(value.wanted, 0, 0, MAX_WANTED),
    coin: int(value.coin, 0, 0, coinCapacity),
    coinCapacity,
    cohorts: objects(value.cohorts).map((cohort) => ({
      id: str(cohort.id, newId()),
      name: str(cohort.name),
      kind: cohort.kind === 'expert' ? 'expert' : 'gang',
      type: str(cohort.type),
      notes: str(cohort.notes),
    })),
    clocks: objects(value.clocks).map((clock) => {
      const segments = int(clock.segments, 4, 2, 12)
      return {
        id: str(clock.id, newId()),
        name: str(clock.name),
        kind: str(clock.kind, 'Danger'),
        segments,
        filled: int(clock.filled, 0, 0, segments),
        gmOnly: clock.gmOnly === true,
      }
    }),
    status: Object.fromEntries(
      Object.entries(status)
        .filter((entry): entry is [string, number] => typeof entry[1] === 'number')
        .map(([id, level]) => [id, int(level, 0, -3, 3)]),
    ),
    factions: objects(value.factions).map((faction) => ({
      id: str(faction.id, newId()),
      name: str(faction.name),
      tier: int(faction.tier, 0, 0, 6),
      hold: faction.hold === 'weak' ? 'weak' : 'strong',
      notes: str(faction.notes),
    })),
    log: objects(value.log).map(
      (entry): LogEntry =>
        entry.kind === 'downtime'
          ? {
              id: str(entry.id, newId()),
              kind: 'downtime',
              title: str(entry.title),
              notes: str(entry.notes),
            }
          : {
              id: str(entry.id, newId()),
              kind: 'score',
              title: str(entry.title),
              plan: str(entry.plan),
              detail: str(entry.detail),
              engagement: str(entry.engagement),
              rep: int(entry.rep, 0, 0, 12),
              coin: int(entry.coin, 0, 0, 99),
              heat: int(entry.heat, 0, 0, 20),
              entanglement: str(entry.entanglement),
              notes: str(entry.notes),
            },
    ),
    notes: str(value.notes),
  }
}
