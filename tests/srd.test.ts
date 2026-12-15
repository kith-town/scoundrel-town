import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { CHAPTERS, GROUPS, srdUrl } from '../src/lib/chapters'

const DIR = new URL('../src/srd/', import.meta.url)
const files = readdirSync(DIR).filter((name) => name.endsWith('.md'))
const read = (slug: string): string => readFileSync(new URL(`${slug}.md`, DIR), 'utf8')

describe('the SRD chapters', () => {
  test('every chapter has a file, and every file is a chapter', () => {
    expect(files.map((name) => name.replace(/\.md$/, '')).sort()).toEqual(
      CHAPTERS.map((chapter) => chapter.slug).sort(),
    )
  })

  test('slugs are unique and every group is known', () => {
    expect(new Set(CHAPTERS.map((chapter) => chapter.slug)).size).toBe(CHAPTERS.length)
    for (const chapter of CHAPTERS)
      expect(GROUPS).toContain(chapter.group as (typeof GROUPS)[number])
  })

  test.each(CHAPTERS.map((chapter) => [chapter.slug, chapter.group] as const))(
    '%s cites its SRD page and has a title',
    (slug, group) => {
      const text = read(slug)
      expect(text).toContain(`source: ${JSON.stringify(srdUrl(slug))}`)
      expect(text).toContain(`group: ${JSON.stringify(group)}`)
      expect(text).toMatch(/^---\ntitle: ".+"\n/)
    },
  )

  test('no chapter links to a page outside the site but the SRD, or keeps a Drupal node link', () => {
    for (const { slug } of CHAPTERS) {
      const text = read(slug)
      expect(text).not.toMatch(/\]\(\/node\//)
      for (const [, href] of text.matchAll(/\]\(([^)]+)\)/g)) {
        expect(
          href?.startsWith('/rules/') || href?.startsWith('https://bladesinthedark.com/'),
        ).toBe(true)
      }
    }
  })

  test('no art: the licence covers the text, not the website’s images', () => {
    for (const { slug } of CHAPTERS) expect(read(slug)).not.toMatch(/!\[|<img/)
  })
})
