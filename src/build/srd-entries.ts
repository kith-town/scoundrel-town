/**
 * Reads the named entries (special abilities, upgrades) out of an SRD
 * chapter's markdown, so the starter pack quotes the SRD instead of copying
 * it by hand. An entry is a `##`/`###` heading, or a `term: text` line, with
 * its rules paragraph; the GM-facing notes in blockquotes are left out.
 */

/** Markdown and the import's term spans to plain text. */
export function plain(markdown: string): string {
  return markdown
    .replace(/<span class="term">(.*?)<\/span>/g, '$1')
    .replace(/\[(.*?)\]\([^)]*\)/g, '$1')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/(^|[^\w])_(.+?)_(?=[^\w]|$)/g, '$1$2')
    .replace(/\\(.)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

export function headedEntries(markdown: string): Map<string, string> {
  const entries = new Map<string, string>()
  const sections = markdown.split(/^#{2,3} /m).slice(1)
  for (const section of sections) {
    const [heading = '', ...rest] = section.split('\n')
    const paragraph = rest
      .join('\n')
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .find((block) => block !== '' && !block.startsWith('>'))
    if (paragraph) entries.set(plain(heading), plain(paragraph))
  }
  return entries
}

/** `- Term: text` lines, the term a span or bold, as the upgrade lists write them. */
export function termEntries(markdown: string): Map<string, string> {
  const entries = new Map<string, string>()
  for (const line of markdown.split('\n')) {
    const match =
      /^(?:-\s+)?(?:<span class="term">([^<]+?):?<\/span>|\*\*([^*]+?):?\*\*):?\s*(.+)$/.exec(
        line.trim(),
      )
    const term = match?.[1] ?? match?.[2]
    if (term && match?.[3]) entries.set(plain(term), plain(match[3]))
  }
  return entries
}
