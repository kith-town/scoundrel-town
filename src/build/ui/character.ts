/** /build/character/?id=: the character builder, steps from the SRD's Character Creation. */
import { html, nothing, type TemplateResult } from 'lit-html'
import {
  type Action,
  ATTRIBUTES,
  type Character,
  CREATION_DOTS,
  CREATION_MAX,
  checkCharacter,
  dotsAdded,
  type Pack,
  type Playbook,
  startingActions,
  VICES,
} from '../model'
import * as store from '../store'
import { area, checklist, missing, mount, option, pack, param, shareButton, text } from './common'

const character = store.get('characters', param('id') ?? '')
const share: { link?: string } = {}

function changed(): void {
  if (character) store.save('characters', character)
  update()
}

function set<K extends keyof Character>(key: K): (value: Character[K]) => void {
  return (value) => {
    if (!character) return
    character[key] = value
    changed()
  }
}

/** Dots for one action: click a dot to set the rating, within the creation limits. */
function dots(current: Character, playbook: Playbook, action: Action): TemplateResult {
  const start = startingActions(playbook)[action]
  const rating = current.actions[action]
  const room = CREATION_DOTS - dotsAdded(current, playbook)
  return html`<div class="action">
    <span>${action}</span>
    <span class="dots" role="group" aria-label=${`${action}: ${rating}`}>
      ${[1, 2, 3, 4].map((value) => {
        const target = rating === value ? value - 1 : value
        const allowed = target >= start && target <= CREATION_MAX && target - rating <= room
        return html`<button
          type="button"
          class=${value <= rating ? 'dot on' : 'dot'}
          aria-label=${`Set ${action} to ${target}`}
          ?disabled=${!allowed}
          @click=${() => {
            current.actions[action] = target
            changed()
          }}
        ></button>`
      })}
    </span>
  </div>`
}

function choices(
  label: string,
  name: string,
  options: { name: string; text: string }[],
  value: string,
  pick: (value: string) => void,
) {
  return html`<fieldset class="choices">
    <legend>${label}</legend>
    ${options.map(
      (option) => html`<label class="choice">
        <input type="radio" name=${name} ?checked=${option.name === value} @change=${() => pick(option.name)} />
        <span><strong>${option.name}</strong>${option.text ? html` ${option.text}` : nothing}</span>
      </label>`,
    )}
  </fieldset>`
}

function builder(current: Character, from: Pack, playbook: Playbook): TemplateResult {
  const friendNames = playbook.friends.map((friend) => friend.name)
  return html`
    <div class="toolbar">
      <a href="/build/">Back to Build</a>
      ${shareButton(() => ({ kind: 'character', pack: from, character: current }), share, update)}
      <button
        type="button"
        class="quiet"
        @click=${() => {
          if (!confirm(`Delete ${current.name || 'this character'}?`)) return
          store.remove('characters', current.id)
          location.href = '/build/'
        }}
      >
        Delete
      </button>
    </div>
    <div class="builder">
      <div class="steps">
        <section class="block">
          <h2>${playbook.name}</h2>
          <p>${playbook.descriptor}</p>
          <p class="muted">XP: ${playbook.xpTrigger}</p>
        </section>
        <section class="block">
          <h2>Heritage and background</h2>
          <datalist id="heritages">${from.heritages.map((item) => html`<option value=${item}></option>`)}</datalist>
          <datalist id="backgrounds">${from.backgrounds.map((item) => html`<option value=${item}></option>`)}</datalist>
          <div class="row">
            ${text('Heritage', current.heritage, set('heritage'), { list: 'heritages' })}
            ${text('A detail about your family', current.heritageDetail, set('heritageDetail'))}
          </div>
          <div class="row">
            ${text('Background', current.background, set('background'), { list: 'backgrounds' })}
            ${text('A detail about your past', current.backgroundDetail, set('backgroundDetail'))}
          </div>
        </section>
        <section class="block">
          <h2>Action dots</h2>
          <p class="muted">
            Add ${CREATION_DOTS} dots to the playbook's three: one for your heritage, one for your background, two
            anywhere. No action starts above ${CREATION_MAX}. ${CREATION_DOTS - dotsAdded(current, playbook)} left.
          </p>
          <div class="attributes">
            ${ATTRIBUTES.map(
              (attribute) => html`<div>
                <h3>${attribute.name}</h3>
                ${attribute.actions.map((action) => dots(current, playbook, action))}
              </div>`,
            )}
          </div>
        </section>
        <section class="block">
          ${choices('Special ability', 'ability', playbook.abilities, current.ability, set('ability'))}
        </section>
        <section class="block">
          <h2>Friend and rival</h2>
          <div class="row">
            <label class="field"
              ><span>Close friend</span
              ><select @change=${(event: Event) => set('friend')((event.target as HTMLSelectElement).value)}>
                ${option('', 'Choose', current.friend === '')}
                ${friendNames.map((name) => option(name, name, name === current.friend))}
              </select></label
            >
            <label class="field"
              ><span>Rival</span
              ><select @change=${(event: Event) => set('rival')((event.target as HTMLSelectElement).value)}>
                ${option('', 'Choose', current.rival === '')}
                ${friendNames.map((name) => option(name, name, name === current.rival))}
              </select></label
            >
          </div>
        </section>
        <section class="block">
          <h2>Vice</h2>
          <div class="row">
            <label class="field"
              ><span>Vice</span
              ><select @change=${(event: Event) => set('vice')((event.target as HTMLSelectElement).value)}>
                ${option('', 'Choose', current.vice === '')}
                ${VICES.map((vice) => option(vice, vice, vice === current.vice))}
              </select></label
            >
            ${text('Purveyor (name and place)', current.purveyor, set('purveyor'))}
          </div>
          ${area('What it is, specifically', current.viceDetail, set('viceDetail'))}
        </section>
        <section class="block">
          <h2>Name, alias and look</h2>
          <div class="row">
            ${text('Name', current.name, set('name'))} ${text('Alias', current.alias, set('alias'))}
          </div>
          ${text('Look', current.look, set('look'), { placeholder: 'A few evocative words' })}
        </section>
        <section class="block">
          <h2>Items</h2>
          <p class="muted">You have access to all of these; pick your load on the job.</p>
          <ul class="items">
            ${playbook.items.map(
              (item) => html`<li>
                <strong>${item.name}</strong> <span class="muted">load ${item.load}</span> ${item.text}
              </li>`,
            )}
          </ul>
        </section>
      </div>
      ${checklist(checkCharacter(current, playbook))}
    </div>
  `
}

function view(): TemplateResult {
  if (!character) return missing('character')
  const from = pack(character.packId)
  const playbook = from?.playbooks.find((item) => item.id === character.playbookId)
  return html`<p class="eyebrow">Character · ${from?.name ?? 'missing pack'}</p>
    <h1>${character.name || 'New scoundrel'}</h1>
    ${
      from && playbook
        ? builder(character, from, playbook)
        : html`<p>This character's pack or playbook is no longer saved in this browser. <a href="/build/">Back to Build</a></p>`
    }`
}

const update = mount(view)
