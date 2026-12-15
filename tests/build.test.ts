import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  ACTIONS,
  blankCharacter,
  blankCrew,
  checkCharacter,
  checkCrew,
  checkPack,
  dotsAdded,
} from '../src/build/model'
import { decode, encode } from '../src/build/share'
import { generalUpgrades, STARTER_ID, starterPack } from '../src/build/starter'

const srd = (name: string) =>
  readFileSync(new URL(`../src/srd/${name}.md`, import.meta.url), 'utf8')
const sources = {
  characterPlaybook: srd('character-playbook'),
  crewPlaybook: srd('crew-playbook'),
  crew: srd('crew'),
}
const pack = starterPack(sources)
const general = generalUpgrades(sources)

describe('the starter pack', () => {
  test('is ready to build from', () => {
    expect(pack.id).toBe(STARTER_ID)
    expect(checkPack(pack)).toEqual([])
  })

  test('quotes the SRD for every ability and upgrade', () => {
    for (const playbook of pack.playbooks)
      expect(playbook.abilities.every((ability) => ability.text.length > 20)).toBe(true)
    for (const crewType of pack.crewTypes) {
      expect(crewType.abilities.every((ability) => ability.text.length > 20)).toBe(true)
      expect(crewType.upgrades.every((upgrade) => upgrade.text.length > 10)).toBe(true)
    }
    expect(general.map((upgrade) => upgrade.name)).toContain('Hidden Lair')
    expect(general.find((upgrade) => upgrade.name === 'Cohort')?.cost).toBe(2)
  })

  test('names nothing from Blades in the Dark outside the SRD', () => {
    const text = JSON.stringify(pack).toLowerCase()
    for (const word of [
      'doskvol',
      'duskwall',
      'cutter',
      'hound',
      'leech',
      'lurk',
      'slide',
      'spider',
      'whisper',
      'bravos',
      'shadows',
      'smugglers',
      'hawkers',
      'assassins',
    ])
      expect(text).not.toContain(`"${word}"`)
    expect(text).not.toContain('blades in the dark"')
  })

  test('gives every playbook distinct starting actions', () => {
    for (const playbook of pack.playbooks) expect(playbook.primary).not.toBe(playbook.secondary)
  })
})

describe('character creation', () => {
  const playbook = pack.playbooks[0]
  if (!playbook) throw new Error('no playbook')

  test('a new character has only the playbook dots and an open checklist', () => {
    const character = blankCharacter(pack, playbook)
    expect(dotsAdded(character, playbook)).toBe(0)
    expect(ACTIONS.reduce((sum, action) => sum + character.actions[action], 0)).toBe(3)
    expect(checkCharacter(character, playbook).filter((check) => !check.ok).length).toBeGreaterThan(
      0,
    )
  })

  test('a finished character passes every step', () => {
    const character = blankCharacter(pack, playbook)
    const free = ACTIONS.filter((action) => character.actions[action] === 0).slice(0, 4)
    for (const action of free) character.actions[action] = 1
    Object.assign(character, {
      heritage: 'River folk',
      background: 'Dock worker',
      friend: playbook.friends[0]?.name,
      rival: playbook.friends[1]?.name,
      vice: 'Gambling',
      purveyor: 'Old Brann, at the dog track',
      name: 'Vesk',
    })
    expect(checkCharacter(character, playbook).filter((check) => !check.ok)).toEqual([])
  })

  test('no action starts above 2', () => {
    const character = blankCharacter(pack, playbook)
    character.actions[playbook.primary] = 3
    character.actions[playbook.secondary] += 3
    const dots = checkCharacter(character, playbook).find((check) => check.step === 'Action dots')
    expect(dots?.ok).toBe(false)
  })
})

describe('crew creation', () => {
  const crewType = pack.crewTypes[0]
  if (!crewType) throw new Error('no crew type')

  test('two upgrade boxes, a Cohort filling both', () => {
    const crew = blankCrew(pack, crewType)
    Object.assign(crew, {
      reputation: 'Daring',
      lair: 'A flooded cellar',
      huntingGrounds: 'The market streets',
      operation: crewType.operations[0],
      contact: crewType.contacts[0]?.name,
      name: 'The Lamps',
      upgrades: ['Cohort'],
    })
    expect(checkCrew(crew, crewType, general).filter((check) => !check.ok)).toEqual([])
    crew.upgrades = ['Cohort', 'Vault']
    expect(checkCrew(crew, crewType, general).find((check) => check.step === 'Upgrades')?.ok).toBe(
      false,
    )
  })
})

describe('share links', () => {
  test('round-trip a character with its pack', async () => {
    const playbook = pack.playbooks[1]
    if (!playbook) throw new Error('no playbook')
    const character = blankCharacter(pack, playbook)
    const decoded = await decode(await encode({ kind: 'character', pack, character }))
    expect(decoded).toEqual({ kind: 'character', pack, character })
  })

  test('fill a malformed character and pack from the defaults', async () => {
    const malformed = {
      kind: 'character',
      pack: {
        id: 'p',
        name: 'x',
        heritages: null,
        playbooks: [{ id: 'a', primary: 'Fly' }],
        crewTypes: 'no',
      },
      character: { id: 'c', playbookId: 'a', actions: { Hunt: 9, Nope: 2 } },
    }
    const json = new TextEncoder().encode(JSON.stringify(malformed))
    const deflated = new Uint8Array(
      await new Response(
        new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw')),
      ).arrayBuffer(),
    )
    const fragment = Buffer.from(deflated).toString('base64url')
    const decoded = await decode(fragment)
    if (decoded?.kind !== 'character') throw new Error('not decoded')
    expect(decoded.pack.heritages).toEqual([])
    expect(decoded.pack.crewTypes).toEqual([])
    expect(decoded.pack.playbooks[0]?.primary).toBe('Hunt')
    expect(decoded.pack.playbooks[0]?.abilities).toEqual([])
    expect(decoded.character.actions.Hunt).toBe(4)
    expect(Object.keys(decoded.character.actions)).toEqual([...ACTIONS])
  })

  test('refuse anything that is not one of ours', async () => {
    expect(await decode('not-a-link')).toBeUndefined()
    expect(await decode('')).toBeUndefined()
  })
})
