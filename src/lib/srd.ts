/**
 * The SRD chapters as the site reads them: the Markdown files in src/srd/,
 * written by tools/srd-import.ts, in the table of contents' order.
 */
import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { CHAPTERS, GROUPS } from './chapters'

export interface ChapterPage {
  readonly slug: string
  readonly title: string
  readonly group: string
  readonly order: number
  readonly source: string
  readonly headings: readonly { depth: number; slug: string; text: string }[]
  readonly Content: AstroComponentFactory
  /** The chapter's text without Markdown, for the search index. */
  readonly text: string
}

interface Module {
  frontmatter: { title: string; group: string; order: number; source: string }
  getHeadings: () => { depth: number; slug: string; text: string }[]
  rawContent: () => string
  Content: AstroComponentFactory
}

const modules = import.meta.glob<Module>('../srd/*.md', { eager: true })

const plain = (markdown: string): string =>
  markdown
    .replace(/<[^>]+>/g, '')
    .replace(/[*_#>|`]/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()

const pages: ChapterPage[] = CHAPTERS.map(({ slug }) => {
  const module = modules[`../srd/${slug}.md`]
  if (!module) throw new Error(`src/srd/${slug}.md is missing: run bun run srd:import`)
  return {
    slug,
    ...module.frontmatter,
    headings: module.getHeadings(),
    Content: module.Content,
    text: plain(module.rawContent()),
  }
})

/** Every chapter, in order. */
export const chapters = (): readonly ChapterPage[] => pages

/** One chapter by its slug; throws for a slug the SRD doesn't have. */
export function chapter(slug: string): ChapterPage {
  const found = pages.find((page) => page.slug === slug)
  if (!found) throw new Error(`no SRD chapter "${slug}"`)
  return found
}

/** The chapters grouped as the SRD's table of contents groups them. */
export const grouped = (): { group: string; chapters: ChapterPage[] }[] =>
  GROUPS.map((group) => ({ group, chapters: pages.filter((page) => page.group === group) }))

/** The chapters either side of one, for the page's previous and next links. */
export function neighbours(slug: string): {
  previous: ChapterPage | undefined
  next: ChapterPage | undefined
} {
  const at = pages.findIndex((page) => page.slug === slug)
  return { previous: pages[at - 1], next: pages[at + 1] }
}
