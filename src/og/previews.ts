/**
 * scoundrel.town's link preview images, drawn at build by the kit's renderer
 * (kithtown/astro/og: Satori and resvg in Node, never in the Worker) in the
 * site's own look: dark grey, orange, Barlow Condensed and Inter. One per
 * rules chapter and top section, named by `ogImageFor`.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Previews } from 'kithtown/astro'
import {
  dataUri,
  h,
  img,
  linkPreviews,
  PREVIEW_HEIGHT,
  PREVIEW_WIDTH,
  type PreviewFont,
  type PreviewNode,
  packageFile,
} from 'kithtown/astro/og'
import { CHAPTERS } from '../lib/chapters'

/** What one image says. */
export interface Preview {
  readonly kicker: string
  readonly title: string
  readonly body: string
}

const C = {
  ground: '#1b1c1e',
  raised: '#232427',
  line: '#3a3c40',
  ink: '#f2f0eb',
  muted: '#d6d4cf',
  subtle: '#a3a19b',
  brand: '#f08a3c',
} as const

const local = (path: string): Buffer => readFileSync(fileURLToPath(new URL(path, import.meta.url)))
const font = (file: string): Uint8Array => packageFile(`@fontsource/${file}`, import.meta.url)

const fonts = (): PreviewFont[] => [
  {
    name: 'Barlow Condensed',
    data: font('barlow-condensed/files/barlow-condensed-latin-700-normal.woff'),
    weight: 700,
  },
  { name: 'Inter', data: font('inter/files/inter-latin-400-normal.woff'), weight: 400 },
  { name: 'Inter', data: font('inter/files/inter-latin-600-normal.woff'), weight: 600 },
]

let mark: string | undefined
const markUri = (): string => {
  mark ??= dataUri('image/svg+xml', local('../../public/favicon.svg'))
  return mark
}

/** One preview in the site's look. */
export function draw(p: Preview): PreviewNode {
  const titleSize = p.title.length > 28 ? 84 : p.title.length > 16 ? 104 : 124
  return h(
    'div',
    {
      width: PREVIEW_WIDTH,
      height: PREVIEW_HEIGHT,
      display: 'flex',
      background: C.ground,
      color: C.ink,
      fontFamily: 'Inter',
    },
    h('div', { width: 20, height: PREVIEW_HEIGHT, background: C.brand }),
    column(p, titleSize),
  )
}

function column(p: Preview, titleSize: number): PreviewNode {
  return h(
    'div',
    { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', padding: '64px 80px 48px' },
    h(
      'div',
      {
        fontSize: 28,
        fontWeight: 600,
        letterSpacing: 3,
        textTransform: 'uppercase',
        color: C.brand,
      },
      p.kicker,
    ),
    h(
      'div',
      {
        marginTop: 12,
        fontFamily: 'Barlow Condensed',
        fontWeight: 700,
        fontSize: titleSize,
        lineHeight: 0.95,
        textTransform: 'uppercase',
        display: 'block',
        lineClamp: 2,
      },
      p.title,
    ),
    h(
      'div',
      {
        display: 'block',
        marginTop: 28,
        fontSize: 30,
        lineHeight: 1.45,
        color: C.muted,
        lineClamp: 3,
      },
      p.body,
    ),
    h('div', { flex: 1 }),
    h(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderTop: `2px solid ${C.line}`,
        paddingTop: 24,
      },
      h(
        'div',
        {
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          fontFamily: 'Barlow Condensed',
          fontWeight: 700,
          fontSize: 40,
        },
        img(markUri(), 48),
        'scoundrel.town',
      ),
      h('div', { fontSize: 24, color: C.subtle }, 'Forged in the Dark rules'),
    ),
  )
}

/** A chapter's title and opening words, from its Markdown (Vite's glob isn't here). */
function chapterPreview(slug: string, group: string): Preview {
  const text = local(`../srd/${slug}.md`).toString('utf8')
  const [, front = '', body = ''] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text) ?? []
  const title = /^title:\s*"?(.*?)"?$/m.exec(front)?.[1] ?? slug
  const plain = body
    .replace(/<[^>]+>/g, '')
    .replace(/^#+ .*$/gm, '')
    .replace(/^\s*(?:[-+]|\d+\.)\s+/gm, '')
    .replace(/[*_#>|`]/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
  const words = plain.length > 170 ? `${plain.slice(0, 170).replace(/\s\S*$/, '')}…` : plain
  return { kicker: `Rules · ${group}`, title, body: words }
}

/** Every image: its path and what it shows. */
export function* list(): Generator<[string, Preview]> {
  yield [
    '/og/site.png',
    {
      kicker: 'Forged in the Dark',
      title: 'scoundrel.town',
      body: 'The SRD as linked, searchable pages, with builders for playbooks, crews and scoundrels.',
    },
  ]
  yield [
    '/og/rules.png',
    {
      kicker: 'Reference',
      title: 'Rules',
      body: 'Every chapter of the SRD: actions, rolls, clocks, the crew, the score and downtime.',
    },
  ]
  yield [
    '/og/build.png',
    {
      kicker: 'Build',
      title: 'Packs, scoundrels and crews',
      body: 'Write a game pack for any Forged in the Dark hack, then build characters and crews from it, in your browser.',
    },
  ]
  yield [
    '/og/campaigns.png',
    {
      kicker: 'Campaigns',
      title: 'Campaigns',
      body: 'Run your crew’s campaign on scoundrel.town: coming soon.',
    },
  ]
  yield [
    '/og/license.png',
    {
      kicker: 'License',
      title: 'License',
      body: 'How scoundrel.town uses the SRD (CC BY 3.0), and the license its own code is under.',
    },
  ]
  for (const { slug, group } of CHAPTERS)
    yield [`/og/rules/${slug}.png`, chapterPreview(slug, group)]
}

export const previews: Previews<Preview> = linkPreviews({ list, template: { fonts, draw } })
