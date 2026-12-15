/** /build/crew/?id=: the crew builder, steps from the SRD's Crew Creation. */
import { html, type TemplateResult } from 'lit-html'
import {
  CREATION_UPGRADE_BOXES,
  type Crew,
  type CrewType,
  checkCrew,
  type Pack,
  REPUTATIONS,
  type Upgrade,
  upgradeBoxes,
} from '../model'
import * as store from '../store'
import {
  area,
  checklist,
  GENERAL_UPGRADES,
  missing,
  mount,
  option,
  pack,
  param,
  shareButton,
  text,
} from './common'

const crew = store.get('crews', param('id') ?? '')
const share: { link?: string } = {}

function changed(): void {
  if (crew) store.save('crews', crew)
  update()
}

function set<K extends keyof Crew>(key: K): (value: Crew[K]) => void {
  return (value) => {
    if (!crew) return
    crew[key] = value
    changed()
  }
}

function upgradeList(
  current: Crew,
  crewType: CrewType,
  label: string,
  list: readonly Upgrade[],
): TemplateResult {
  const used = upgradeBoxes(current, crewType, GENERAL_UPGRADES)
  return html`<fieldset class="choices">
    <legend>${label}</legend>
    ${list.map((upgrade) => {
      const chosen = current.upgrades.includes(upgrade.name)
      const fits = chosen || used + upgrade.cost <= CREATION_UPGRADE_BOXES
      return html`<label class="choice">
        <input
          type="checkbox"
          ?checked=${chosen}
          ?disabled=${!fits}
          @change=${() => {
            current.upgrades = chosen
              ? current.upgrades.filter((name) => name !== upgrade.name)
              : [...current.upgrades, upgrade.name]
            changed()
          }}
        />
        <span
          ><strong>${upgrade.name}</strong> <span class="muted">${upgrade.cost} ${upgrade.cost === 1 ? 'box' : 'boxes'}</span>
          ${upgrade.text}</span
        >
      </label>`
    })}
  </fieldset>`
}

function builder(current: Crew, from: Pack, crewType: CrewType): TemplateResult {
  const operations = crewType.operations.filter((operation) => operation.trim() !== '')
  return html`
    <div class="toolbar">
      <a href="/build/">Back to Build</a>
      ${shareButton(() => ({ kind: 'crew', pack: from, crew: current }), share, update)}
      <button
        type="button"
        class="quiet"
        @click=${() => {
          if (!confirm(`Delete ${current.name || 'this crew'}?`)) return
          store.remove('crews', current.id)
          location.href = '/build/'
        }}
      >
        Delete
      </button>
    </div>
    <div class="builder">
      <div class="steps">
        <section class="block">
          <h2>${crewType.name}</h2>
          <p>${crewType.descriptor}</p>
          <p class="muted">XP: ${crewType.xpTrigger}</p>
          <p class="stats">
            <span><strong>Tier</strong> 0</span><span><strong>Hold</strong> strong</span><span><strong>Rep</strong> 0</span
            ><span><strong>Coin</strong> 2</span>
          </p>
          <p class="muted">
            Starting upgrades: ${crewType.startingUpgrades.filter((name) => name.trim() !== '').join(', ') || 'none'}
          </p>
        </section>
        <section class="block">
          <h2>Reputation and lair</h2>
          <datalist id="reputations">${REPUTATIONS.map((item) => html`<option value=${item}></option>`)}</datalist>
          ${text('Reputation', current.reputation, set('reputation'), { list: 'reputations' })}
          ${area('Lair', current.lair, set('lair'), 'Where the crew makes its lair; at Tier 0 it is modest.')}
        </section>
        <section class="block">
          <h2>Hunting grounds</h2>
          ${area('Where', current.huntingGrounds, set('huntingGrounds'), 'Three or four city blocks you know well.')}
          <label class="field"
            ><span>Preferred operation</span
            ><select @change=${(event: Event) => set('operation')((event.target as HTMLSelectElement).value)}>
              ${option('', 'Choose', current.operation === '')}
              ${operations.map((operation) => option(operation, operation, operation === current.operation))}
            </select></label
          >
        </section>
        <section class="block">
          <fieldset class="choices">
            <legend>Special ability</legend>
            ${crewType.abilities.map(
              (ability) => html`<label class="choice">
                <input
                  type="radio"
                  name="ability"
                  ?checked=${ability.name === current.ability}
                  @change=${() => set('ability')(ability.name)}
                />
                <span><strong>${ability.name}</strong> ${ability.text}</span>
              </label>`,
            )}
          </fieldset>
        </section>
        <section class="block">
          <h2>Upgrades</h2>
          <p class="muted">
            Fill ${CREATION_UPGRADE_BOXES} upgrade boxes:
            ${upgradeBoxes(current, crewType, GENERAL_UPGRADES)} of ${CREATION_UPGRADE_BOXES} used.
          </p>
          ${upgradeList(current, crewType, `${crewType.name} upgrades`, crewType.upgrades)}
          ${upgradeList(current, crewType, 'General upgrades', GENERAL_UPGRADES)}
        </section>
        <section class="block">
          <fieldset class="choices">
            <legend>Favorite contact</legend>
            ${crewType.contacts.map(
              (contact) => html`<label class="choice">
                <input
                  type="radio"
                  name="contact"
                  ?checked=${contact.name === current.contact}
                  @change=${() => set('contact')(contact.name)}
                />
                <span><strong>${contact.name}</strong> ${contact.text}</span>
              </label>`,
            )}
          </fieldset>
        </section>
        <section class="block">
          <h2>Name</h2>
          ${text('Crew name', current.name, set('name'))}
        </section>
      </div>
      ${checklist(checkCrew(current, crewType, GENERAL_UPGRADES))}
    </div>
  `
}

function view(): TemplateResult {
  if (!crew) return missing('crew')
  const from = pack(crew.packId)
  const crewType = from?.crewTypes.find((item) => item.id === crew.crewTypeId)
  return html`<p class="eyebrow">Crew · ${from?.name ?? 'missing pack'}</p>
    <h1>${crew.name || 'New crew'}</h1>
    ${
      from && crewType
        ? builder(crew, from, crewType)
        : html`<p>This crew's pack or crew type is no longer saved in this browser. <a href="/build/">Back to Build</a></p>`
    }`
}

const update = mount(view)
