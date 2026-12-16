/**
 * scoundrel.town: a static Astro site served as Workers Static Assets
 * (wrangler.jsonc). Every page is pre-rendered from the SRD Markdown in
 * src/srd/. `kithtown/astro` adds /llms.txt, the sitemap, the family's
 * baseline headers, the link preview images and the build's refusals (dead links, page heads, the
 * home page).
 *
 * No /api/info.json yet (`info: false`): the kit's game config expects a
 * private rules repo and paged books, and this SRD is open web pages. That
 * gap is the kit's to close (docs/PLAN.md).
 */
import { defineConfig } from 'astro/config'
import kithtown from 'kithtown/astro'
import { llms } from './src/llms'
import { previews } from './src/og/previews'

export const SITE = 'https://scoundrel.town'

export default defineConfig({
  site: SITE,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    kithtown({
      game: { name: 'scoundrel.town', site: SITE },
      info: false,
      llms,
      // Link preview images, drawn at build by the kit in the site's look (src/og/).
      previews,
      headers: true,
      refuse: {
        notFound: true,
        head: { require: ['title', 'description', 'canonical', 'og:image'] },
      },
    }),
  ],
})
