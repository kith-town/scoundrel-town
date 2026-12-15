/** `/llms.txt` (llmstxt.org): what the site is, its licence, and where the rules are. */
import { readFileSync } from 'node:fs'
import type { LlmsTxt } from 'kithtown/api'
import { CHAPTERS } from './lib/chapters'

/** A chapter's title from its Markdown's front matter (the config loads before Vite's globs). */
const titleOf = (slug: string): string => {
  const markdown = readFileSync(new URL(`./srd/${slug}.md`, import.meta.url), 'utf8')
  const line = markdown.split('\n').find((text) => text.startsWith('title: '))
  return line ? (JSON.parse(line.slice('title: '.length)) as string) : slug
}

const site = 'https://scoundrel.town'

export const llms: LlmsTxt = {
  title: 'scoundrel.town',
  summary:
    'A rules reference for Forged in the Dark games, built on the Blades in the Dark System Reference Document.',
  text: [
    'The rules text is the Blades in the Dark SRD by One Seven Design, developed and authored by John Harper, used under the Creative Commons Attribution 3.0 Unported license. scoundrel.town is not affiliated with One Seven Design.',
  ],
  sections: [
    {
      heading: 'Rules',
      links: CHAPTERS.map(({ slug }) => ({
        title: titleOf(slug),
        url: `${site}/rules/${slug}/`,
      })),
    },
    {
      heading: 'Pages',
      links: [{ title: 'License', url: `${site}/license/` }],
    },
  ],
}
