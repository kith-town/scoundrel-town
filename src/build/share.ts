/**
 * Share links carry a pack, character, crew or campaign in the URL fragment,
 * deflated and base64url-encoded, so it never reaches a server. A character
 * or crew travels with its pack, so the link works for someone without it.
 */
import { asCampaign, type Campaign } from '../campaigns/model'
import type { Character, Crew, Pack } from './model'
import { asCharacter, asCrew, asPack } from './model'

export type Shared =
  | { kind: 'pack'; pack: Pack }
  | { kind: 'character'; pack: Pack; character: Character }
  | { kind: 'crew'; pack: Pack; crew: Crew }
  | { kind: 'campaign'; pack: Pack; crew: Crew; campaign: Campaign }

async function pipe(
  bytes: Uint8Array,
  stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

export async function encode(shared: Shared): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(shared))
  return toBase64Url(await pipe(json, new CompressionStream('deflate-raw')))
}

/** Reads a fragment back; undefined when it isn't one of ours. */
export async function decode(fragment: string): Promise<Shared | undefined> {
  try {
    const json = await pipe(fromBase64Url(fragment), new DecompressionStream('deflate-raw'))
    const value = JSON.parse(new TextDecoder().decode(json)) as Record<string, unknown> | null
    const pack = asPack(value?.pack)
    if (!value || !pack) return undefined
    if (value.kind === 'pack') return { kind: 'pack', pack }
    const character = value.kind === 'character' ? asCharacter(value.character) : undefined
    if (character) return { kind: 'character', pack, character }
    const crew = value.kind === 'crew' || value.kind === 'campaign' ? asCrew(value.crew) : undefined
    if (crew && value.kind === 'crew') return { kind: 'crew', pack, crew }
    const campaign = value.kind === 'campaign' ? asCampaign(value.campaign) : undefined
    if (crew && campaign) return { kind: 'campaign', pack, crew, campaign }
    return undefined
  } catch {
    return undefined
  }
}

export async function shareUrl(shared: Shared, origin: string): Promise<string> {
  return `${origin}/build/shared/#${await encode(shared)}`
}
