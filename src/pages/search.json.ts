/** The search index the home page's search box reads: every chapter and every heading in it. */
import { chapters } from '../lib/srd'

export function GET(): Response {
  const entries = chapters().flatMap((page) => [
    {
      title: page.title,
      group: page.group,
      url: `/rules/${page.slug}/`,
      text: page.text.slice(0, 600),
    },
    ...page.headings
      .filter((heading) => heading.depth <= 3)
      .map((heading) => ({
        title: heading.text,
        group: page.title,
        url: `/rules/${page.slug}/#${heading.slug}`,
        text: '',
      })),
  ])
  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json' } })
}
