/**
 * Build keeps everything in this browser's localStorage: nothing leaves it
 * except in a share link the player makes. Each kind is one JSON list.
 */
import { asCampaign, type Campaign } from '../campaigns/model'
import type { Character, Crew, Pack } from './model'
import { asCharacter, asCrew, asPack } from './model'

interface Kinds {
  packs: Pack
  characters: Character
  crews: Crew
  campaigns: Campaign
}

const PARSE: { [K in keyof Kinds]: (item: unknown) => Kinds[K] | undefined } = {
  packs: asPack,
  characters: asCharacter,
  crews: asCrew,
  campaigns: asCampaign,
}

const KEY = (kind: keyof Kinds): string => `scoundrel.town/${kind}`

function read<K extends keyof Kinds>(kind: K): Kinds[K][] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY(kind)) ?? '[]')
    if (!Array.isArray(value)) return []
    const parse: (item: unknown) => Kinds[K] | undefined = PARSE[kind]
    return value.map(parse).filter((item): item is Kinds[K] => item !== undefined)
  } catch {
    return []
  }
}

function write<K extends keyof Kinds>(kind: K, list: Kinds[K][]): void {
  localStorage.setItem(KEY(kind), JSON.stringify(list))
}

export function list<K extends keyof Kinds>(kind: K): Kinds[K][] {
  return read(kind)
}

export function get<K extends keyof Kinds>(kind: K, id: string): Kinds[K] | undefined {
  return read(kind).find((item) => item.id === id)
}

export function save<K extends keyof Kinds>(kind: K, item: Kinds[K]): void {
  const all = read(kind)
  const at = all.findIndex((other) => other.id === item.id)
  if (at === -1) all.push(item)
  else all[at] = item
  write(kind, all)
}

export function remove(kind: keyof Kinds, id: string): void {
  write(
    kind,
    read(kind).filter((item) => item.id !== id),
  )
}
