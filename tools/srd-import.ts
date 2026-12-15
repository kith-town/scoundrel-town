/**
 * Imports the Blades in the Dark SRD (CC BY 3.0, One Seven Design) from
 * bladesinthedark.com into src/srd/<slug>.md, one file per chapter.
 *
 *   bun tools/srd-import.ts            # fetch every chapter, then convert
 *   bun tools/srd-import.ts --cached   # convert what cache/ already holds
 *
 * Only the chapter text is kept: the site's art and diagrams are left out
 * (the licence covers the text, not the artwork), and links between chapters
 * are pointed at our own /rules/ pages. Re-run it only when the SRD changes;
 * the Markdown is the record after that, and reviewed in git.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { type HTMLElement, parse } from 'node-html-parser'
import TurndownService from 'turndown'
import { tables } from 'turndown-plugin-gfm'
import { CHAPTERS, srdUrl } from '../src/lib/chapters'

const CACHE = 'cache'
const OUT = 'src/srd'
const cached = process.argv.includes('--cached')
const known = new Set(CHAPTERS.map((chapter) => chapter.slug))
/** The SRD links some chapters by Drupal node (`/node/10`): each page names its own. */
const nodes = new Map<string, string>()

const turndown = new TurndownService({
  headingStyle: 'atx',
  bulletListMarker: '-',
  emDelimiter: '_',
})
turndown.use(tables)
// Game terms stay marked, so the site can style them.
turndown.addRule('game-term', {
  filter: (node) => node.nodeName === 'SPAN' && node.classList.contains('game-term'),
  replacement: (content) => `<span class="term">${content}</span>`,
})
turndown.addRule('no-art', { filter: ['img', 'figure'], replacement: () => '' })
turndown.addRule('links', {
  filter: 'a',
  replacement: (content, node) => {
    const href = (node as HTMLAnchorElement).getAttribute('href') ?? ''
    const [, path = '', hash = ''] =
      /^(?:https?:\/\/(?:www\.)?bladesinthedark\.com)?\/?([^?#]*?)\/?(?:\?[^#]*)?(#.*)?$/.exec(
        href,
      ) ?? []
    const slug = nodes.get(path) ?? path
    if (known.has(slug)) return `[${content}](/rules/${slug}/${hash})`
    return href.startsWith('http') ? `[${content}](${href})` : content
  },
})

async function html(slug: string): Promise<string> {
  const file = `${CACHE}/${slug}.html`
  if (cached || existsSync(file)) return readFileSync(file, 'utf8')
  const response = await fetch(srdUrl(slug))
  if (!response.ok) throw new Error(`${srdUrl(slug)} answered ${response.status}`)
  const text = await response.text()
  mkdirSync(CACHE, { recursive: true })
  writeFileSync(file, text)
  return text
}

/** Rewrites what Markdown tables can't hold: spans, and the action-dot tables. */
function tidy(body: HTMLElement): void {
  for (const cell of body.querySelectorAll('[colspan]')) {
    const span = Number(cell.getAttribute('colspan'))
    cell.removeAttribute('colspan')
    for (let i = 1; i < span; i++)
      cell.insertAdjacentHTML(
        'afterend',
        `<${cell.tagName.toLowerCase()}></${cell.tagName.toLowerCase()}>`,
      )
  }
  for (const table of body.querySelectorAll('table.table-actions')) {
    const rows = table.querySelectorAll('tr')
    const head = rows[0]?.text.trim() ?? ''
    const lines = rows.slice(1).map((row) => {
      const cells = row.querySelectorAll('td')
      const dots = cells
        .filter((cell) => cell.querySelector('.icon-circle'))
        .map((cell) => (cell.querySelector('.icon-circle.filled') ? '●' : '○'))
        .join('')
      return `<tr><td>${dots}</td><td>${cells.at(-1)?.innerHTML.trim() ?? ''}</td></tr>`
    })
    const caption = table.querySelector('caption')
    const note = caption ? `<p><em>${caption.innerHTML.replace(/<br\s*\/?>/g, ' ')}</em></p>` : ''
    table.replaceWith(
      `<table><thead><tr><th>${head}</th><th></th></tr></thead><tbody>${lines.join('')}</tbody></table>${note}`,
    )
  }
  for (const dot of body.querySelectorAll('.icon-circle'))
    dot.replaceWith(dot.classList.contains('filled') ? '●' : '○')
}

for (const { slug } of CHAPTERS) {
  const shortlink = parse(await html(slug))
    .querySelector('link[rel="shortlink"]')
    ?.getAttribute('href')
  const node = shortlink?.match(/node\/\d+$/)?.[0]
  if (node) nodes.set(node, slug)
}

mkdirSync(OUT, { recursive: true })
for (const [order, { slug, group }] of CHAPTERS.entries()) {
  const page = parse(await html(slug))
  const title = page.querySelector('.main-content__title')?.text.trim()
  const body = page.querySelector('article .text-long')
  if (!title || !body) throw new Error(`${slug}: no title or text found`)
  tidy(body)
  const markdown = turndown
    .turndown(body.innerHTML)
    .replace(/­/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  const front = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `group: ${JSON.stringify(group)}`,
    `order: ${order + 1}`,
    `source: ${JSON.stringify(srdUrl(slug))}`,
    '---',
  ].join('\n')
  writeFileSync(`${OUT}/${slug}.md`, `${front}\n\n${markdown}\n`)
  console.log(`${slug}: ${title}`)
}
