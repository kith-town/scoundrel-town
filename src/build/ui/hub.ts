/** /build/: your packs, characters and crews, and where new ones start. */
import { html, nothing } from 'lit-html'
import { blankCharacter, blankCrew, blankPack, type Pack } from '../model'
import { STARTER_ID } from '../starter'
import * as store from '../store'
import { href, mount, option, pack, packs } from './common'

const state = { packId: STARTER_ID, playbookId: '', crewTypeId: '' }

function copyOf(source: Pack): Pack {
  const copy = structuredClone(source)
  return { ...copy, id: blankPack().id, name: `${source.name} (copy)`, author: '' }
}

function newPack(): void {
  const created = blankPack()
  store.save('packs', created)
  location.href = href('pack', created.id)
}

function newCharacter(chosen: Pack): void {
  const playbook =
    chosen.playbooks.find((item) => item.id === state.playbookId) ?? chosen.playbooks[0]
  if (!playbook) return
  const character = blankCharacter(chosen, playbook)
  store.save('characters', character)
  location.href = href('character', character.id)
}

function newCrew(chosen: Pack): void {
  const crewType =
    chosen.crewTypes.find((item) => item.id === state.crewTypeId) ?? chosen.crewTypes[0]
  if (!crewType) return
  const crew = blankCrew(chosen, crewType)
  store.save('crews', crew)
  location.href = href('crew', crew.id)
}

function view() {
  const all = packs()
  const chosen = pack(state.packId) ?? all[0]
  const characters = store.list('characters')
  const crews = store.list('crews')
  return html`
    <section class="block">
      <h2>Packs</h2>
      <p class="muted">A pack holds the playbooks, crew types and factions of one setting or hack.</p>
      <ul class="cards-list">
        ${all.map(
          (item) => html`<li class="item">
            <div>
              <a href=${href('pack', item.id)}><strong>${item.name}</strong></a>
              <span class="muted">${item.playbooks.length} playbooks · ${item.crewTypes.length} crew types</span>
            </div>
            <div class="actions">
              <button
                type="button"
                class="quiet"
                @click=${() => {
                  const copy = copyOf(item)
                  store.save('packs', copy)
                  location.href = href('pack', copy.id)
                }}
              >
                Copy
              </button>
              ${
                item.id === STARTER_ID
                  ? nothing
                  : html`<button
                    type="button"
                    class="quiet"
                    @click=${() => {
                      if (
                        !confirm(
                          `Delete the pack "${item.name}"? Characters and crews made from it stay.`,
                        )
                      )
                        return
                      store.remove('packs', item.id)
                      update()
                    }}
                  >
                    Delete
                  </button>`
              }
            </div>
          </li>`,
        )}
      </ul>
      <button type="button" @click=${newPack}>New blank pack</button>
    </section>

    <section class="block">
      <h2>Start something</h2>
      <label class="field"
        ><span>Pack</span
        ><select
          @change=${(event: Event) => {
            state.packId = (event.target as HTMLSelectElement).value
            state.playbookId = ''
            state.crewTypeId = ''
            update()
          }}
        >
          ${all.map((item) => option(item.id, item.name, item.id === chosen?.id))}
        </select></label
      >
      ${
        chosen
          ? html`<div class="starts">
            <div>
              <label class="field"
                ><span>Playbook</span
                ><select @change=${(event: Event) => (state.playbookId = (event.target as HTMLSelectElement).value)}>
                  ${chosen.playbooks.map((item) =>
                    option(item.id, item.name, item.id === state.playbookId),
                  )}
                </select></label
              >
              <button type="button" ?disabled=${chosen.playbooks.length === 0} @click=${() => newCharacter(chosen)}>
                New character
              </button>
            </div>
            <div>
              <label class="field"
                ><span>Crew type</span
                ><select @change=${(event: Event) => (state.crewTypeId = (event.target as HTMLSelectElement).value)}>
                  ${chosen.crewTypes.map((item) =>
                    option(item.id, item.name, item.id === state.crewTypeId),
                  )}
                </select></label
              >
              <button type="button" ?disabled=${chosen.crewTypes.length === 0} @click=${() => newCrew(chosen)}>
                New crew
              </button>
            </div>
          </div>`
          : nothing
      }
    </section>

    <section class="block">
      <h2>Your scoundrels</h2>
      ${
        characters.length === 0
          ? html`<p class="muted">None yet.</p>`
          : html`<ul class="cards-list">
            ${characters.map((character) => {
              const from = pack(character.packId)
              const playbook = from?.playbooks.find((item) => item.id === character.playbookId)
              return html`<li class="item">
                <a href=${href('character', character.id)}><strong>${character.name || 'Unnamed'}</strong></a>
                <span class="muted">${playbook?.name ?? 'Missing playbook'} · ${from?.name ?? 'Missing pack'}</span>
              </li>`
            })}
          </ul>`
      }
    </section>

    <section class="block">
      <h2>Your crews</h2>
      ${
        crews.length === 0
          ? html`<p class="muted">None yet.</p>`
          : html`<ul class="cards-list">
            ${crews.map((crew) => {
              const from = pack(crew.packId)
              const crewType = from?.crewTypes.find((item) => item.id === crew.crewTypeId)
              return html`<li class="item">
                <a href=${href('crew', crew.id)}><strong>${crew.name || 'Unnamed crew'}</strong></a>
                <span class="muted">${crewType?.name ?? 'Missing crew type'} · ${from?.name ?? 'Missing pack'}</span>
              </li>`
            })}
          </ul>`
      }
    </section>
  `
}

const update = mount(view)
