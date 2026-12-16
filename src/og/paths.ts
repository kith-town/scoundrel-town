/**
 * Which link preview image a page names: one per rules chapter, one per top
 * section, and the site's own for the rest. `src/og/previews.ts` draws each
 * at build (kithtown/astro/og), so every path named here exists.
 */

/** The preview image's path for a page's path. */
export function ogImageFor(pathname: string): string {
  const [top, slug] = pathname.split('/').filter(Boolean)
  if (top === 'rules' && slug) return `/og/rules/${slug}.png`
  if (top === 'rules' || top === 'build' || top === 'campaigns' || top === 'license')
    return `/og/${top}.png`
  return '/og/site.png'
}
