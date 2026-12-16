import { describe, expect, test } from 'bun:test'
import { CHAPTERS } from '../src/lib/chapters'
import { ogImageFor } from '../src/og/paths'
import { list } from '../src/og/previews'

const drawn = new Map(list())

describe('link preview images', () => {
  test('each page names an image the build draws', () => {
    const pages = [
      '/',
      '/rules/',
      '/build/',
      '/build/character/',
      '/campaigns/',
      '/license/',
      '/missing/',
    ]
    for (const { slug } of CHAPTERS) pages.push(`/rules/${slug}/`)
    for (const page of pages) expect(drawn.has(ogImageFor(page))).toBe(true)
  })

  test('a chapter gets its own image, a page under a section its section’s', () => {
    expect(ogImageFor('/rules/basics/')).toBe('/og/rules/basics.png')
    expect(ogImageFor('/build/crew/')).toBe('/og/build.png')
    expect(ogImageFor('/nowhere/')).toBe('/og/site.png')
  })

  test("a chapter's image says its title, group and opening words, no Markdown", () => {
    const basics = drawn.get('/og/rules/basics.png')
    expect(basics?.title).toBe('The Basics')
    expect(basics?.kicker).toBe('Rules · The Basics')
    expect(basics?.body.length).toBeGreaterThan(40)
    expect(basics?.body).not.toMatch(/[#*_`[\]]/)
    for (const { slug } of CHAPTERS) {
      const body = drawn.get(`/og/rules/${slug}.png`)?.body ?? ''
      expect(body).not.toMatch(/[#*_`[\]]|(^|\s)[-+](\s|$)|(^|\s)\d+\.\s/)
    }
  })
})
