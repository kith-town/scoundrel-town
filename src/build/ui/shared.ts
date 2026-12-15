/** /build/shared/#…: opens a share link, shows what it holds, saves a copy here. */
import { html, type TemplateResult } from 'lit-html'
import { newId } from '../model'
import { decode, type Shared } from '../share'
import * as store from '../store'
import { href, mount, pack } from './common'

let shared: Shared | undefined
let loading = true

/**
 * Saves the shared pack, then the character or crew. A pack this browser
 * already holds word for word is reused; one that differs (an older or newer
 * copy) is saved beside it under a new id, so nothing local is overwritten
 * and the shared character still finds its playbook.
 */
function keep(value: Shared): string {
  const local = pack(value.pack.id)
  let packId = value.pack.id
  if (!local) store.save('packs', value.pack)
  else if (JSON.stringify(local) !== JSON.stringify(value.pack)) {
    packId = newId()
    store.save('packs', { ...value.pack, id: packId })
  }
  if (value.kind === 'pack') return href('pack', packId)
  if (value.kind === 'character') {
    const character = { ...value.character, id: newId(), packId }
    store.save('characters', character)
    return href('character', character.id)
  }
  const crew = { ...value.crew, id: newId(), packId }
  store.save('crews', crew)
  if (value.kind === 'crew') return href('crew', crew.id)
  const campaign = { ...value.campaign, id: newId(), packId, crewId: crew.id }
  store.save('campaigns', campaign)
  return href('campaign', campaign.id)
}

function summary(value: Shared): TemplateResult {
  if (value.kind === 'pack')
    return html`<h1>${value.pack.name}</h1>
      <p>
        A pack with ${value.pack.playbooks.length} playbooks and ${value.pack.crewTypes.length} crew types, by
        ${value.pack.author || 'an unnamed author'}.
      </p>
      <p class="muted">Licence, as its author gives it: ${value.pack.licence || 'not stated'}</p>`
  if (value.kind === 'character') {
    const playbook = value.pack.playbooks.find((item) => item.id === value.character.playbookId)
    return html`<h1>${value.character.name || 'A scoundrel'}</h1>
      <p>${playbook?.name ?? 'A playbook'} from the pack ${value.pack.name}.</p>`
  }
  if (value.kind === 'campaign')
    return html`<h1>${value.campaign.name || 'A campaign'}</h1>
      <p>The crew ${value.crew.name || 'without a name'}, playing the pack ${value.pack.name}.</p>`
  const crewType = value.pack.crewTypes.find((item) => item.id === value.crew.crewTypeId)
  return html`<h1>${value.crew.name || 'A crew'}</h1>
    <p>${crewType?.name ?? 'A crew type'} from the pack ${value.pack.name}.</p>`
}

function view(): TemplateResult {
  if (loading) return html`<p class="muted">Opening the link…</p>`
  if (!shared)
    return html`<h1>This link doesn't open</h1>
      <p>It may have been cut short when it was copied. <a href="/build/">Go to Build</a></p>`
  const value = shared
  return html`<p class="eyebrow">Shared with you</p>
    ${summary(value)}
    <p>Save a copy to this browser to open and edit it. The person who shared it keeps their own.</p>
    <div class="toolbar">
      <button type="button" @click=${() => (location.href = keep(value))}>Save a copy</button>
      <a href="/build/">Not now</a>
    </div>`
}

const update = mount(view)
decode(location.hash.slice(1)).then((value) => {
  shared = value
  loading = false
  update()
})
