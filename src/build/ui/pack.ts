/** /build/pack/?id=: a pack's editor, or the starter pack read-only. */
import { html, nothing, type TemplateResult } from 'lit-html'
import {
  ACTIONS,
  type Action,
  blankCrewType,
  blankFaction,
  blankPlaybook,
  type CrewType,
  checkPack,
  type Item,
  newId,
  type Pack,
  type Playbook,
} from '../model'
import { STARTER_ID } from '../starter'
import * as store from '../store'
import {
  area,
  entries,
  lines,
  missing,
  mount,
  option,
  pack,
  param,
  shareButton,
  text,
} from './common'

const found = pack(param('id') ?? '')
const readOnly = found?.id === STARTER_ID
const share: { link?: string } = {}
const open = new Set<string>()

function changed(): void {
  if (found && !readOnly) store.save('packs', found)
  update()
}

function actionSelect(label: string, value: Action, set: (value: Action) => void): TemplateResult {
  return html`<label class="field"
    ><span>${label}</span
    ><select
      @change=${(event: Event) => {
        set((event.target as HTMLSelectElement).value as Action)
        changed()
      }}
    >
      ${ACTIONS.map((action) => option(action, action, action === value))}
    </select></label
  >`
}

function loadSelect(item: Item): TemplateResult {
  return html`<label class="field"
    ><span>Load</span
    ><select
      @change=${(event: Event) => {
        item.load = Number((event.target as HTMLSelectElement).value) as Item['load']
        changed()
      }}
    >
      ${([0, 1, 2] as const).map((load) => option(String(load), String(load), item.load === load))}
    </select></label
  >`
}

function costInput(upgrade: { cost: number }): TemplateResult {
  return html`<label class="field"
    ><span>Boxes</span
    ><input
      type="number"
      min="1"
      max="4"
      .value=${String(upgrade.cost)}
      @input=${(event: Event) => {
        upgrade.cost = Math.max(1, Number((event.target as HTMLInputElement).value) || 1)
        changed()
      }}
  /></label>`
}

function toggle(
  id: string,
  title: string,
  body: () => TemplateResult,
  remove: () => void,
): TemplateResult {
  const isOpen = open.has(id)
  return html`<div class="part">
    <div class="part-head">
      <button
        type="button"
        class="quiet"
        aria-expanded=${isOpen ? 'true' : 'false'}
        @click=${() => {
          if (isOpen) open.delete(id)
          else open.add(id)
          update()
        }}
      >
        ${isOpen ? '▾' : '▸'} ${title}
      </button>
      <button type="button" class="quiet" @click=${remove}>Remove</button>
    </div>
    ${isOpen ? html`<div class="part-body">${body()}</div>` : nothing}
  </div>`
}

function playbookEditor(playbook: Playbook): TemplateResult {
  return html`
    ${text('Name', playbook.name, (value) => {
      playbook.name = value
      changed()
    })}
    ${area('Descriptor', playbook.descriptor, (value) => {
      playbook.descriptor = value
      changed()
    })}
    ${area(
      'XP trigger',
      playbook.xpTrigger,
      (value) => {
        playbook.xpTrigger = value
        changed()
      },
      'Mark xp at the end of a session if you addressed a challenge with…',
    )}
    <div class="row">
      ${actionSelect('Primary action (2 dots)', playbook.primary, (value) => (playbook.primary = value))}
      ${actionSelect('Secondary action (1 dot)', playbook.secondary, (value) => (playbook.secondary = value))}
    </div>
    ${entries('Special abilities', playbook.abilities, () => ({ name: '', text: '' }), changed)}
    ${entries('Friends and rivals', playbook.friends, () => ({ name: '', text: '' }), changed)}
    ${entries('Items', playbook.items, (): Item => ({ name: '', text: '', load: 1 }), changed, loadSelect)}
  `
}

function crewTypeEditor(crewType: CrewType): TemplateResult {
  return html`
    ${text('Name', crewType.name, (value) => {
      crewType.name = value
      changed()
    })}
    ${area('Descriptor', crewType.descriptor, (value) => {
      crewType.descriptor = value
      changed()
    })}
    ${area(
      'XP trigger',
      crewType.xpTrigger,
      (value) => {
        crewType.xpTrigger = value
        changed()
      },
      'Earn xp when you execute a successful…',
    )}
    ${lines('Starting upgrades', crewType.startingUpgrades, (value) => {
      crewType.startingUpgrades = value
      changed()
    })}
    ${lines('Favored operations', crewType.operations, (value) => {
      crewType.operations = value
      changed()
    })}
    ${entries('Contacts', crewType.contacts, () => ({ name: '', text: '' }), changed)}
    ${entries('Special abilities', crewType.abilities, () => ({ name: '', text: '' }), changed)}
    ${entries('Crew upgrades', crewType.upgrades, () => ({ name: '', text: '', cost: 1 }), changed, costInput)}
  `
}

function readView(item: Pack): TemplateResult {
  return html`
    <p class="lead">${item.notes}</p>
    <p class="muted">Licence: ${item.licence}</p>
    <p>
      <a class="button" href="/build/">Back to Build</a> The starter pack can't be edited: copy it on the Build page to
      make it your own.
    </p>
    <h2>Playbooks</h2>
    ${item.playbooks.map(
      (playbook) => html`<article class="sheet-part">
        <h3>${playbook.name}</h3>
        <p>${playbook.descriptor}</p>
        <p class="muted">XP: ${playbook.xpTrigger} · Starts with ${playbook.primary} 2, ${playbook.secondary} 1</p>
        <dl>
          ${playbook.abilities.map((ability) => html`<dt>${ability.name}</dt><dd>${ability.text}</dd>`)}
        </dl>
      </article>`,
    )}
    <h2>Crew types</h2>
    ${item.crewTypes.map(
      (crewType) => html`<article class="sheet-part">
        <h3>${crewType.name}</h3>
        <p>${crewType.descriptor}</p>
        <p class="muted">XP: ${crewType.xpTrigger} · Operations: ${crewType.operations.join(', ')}</p>
        <dl>
          ${crewType.abilities.map((ability) => html`<dt>${ability.name}</dt><dd>${ability.text}</dd>`)}
        </dl>
      </article>`,
    )}
  `
}

function editView(item: Pack): TemplateResult {
  const problems = checkPack(item)
  return html`
    <div class="toolbar">
      <a href="/build/">Back to Build</a>
      ${shareButton(() => ({ kind: 'pack', pack: item }), share, update)}
    </div>
    ${
      problems.length > 0
        ? html`<aside class="checks"><p class="eyebrow">Still to do</p><ul>${problems.map((problem) => html`<li class="todo">${problem}</li>`)}</ul></aside>`
        : html`<aside class="checks"><p class="eyebrow">Ready to build from</p></aside>`
    }
    <section class="block">
      <h2>About</h2>
      ${text('Pack name', item.name, (value) => {
        item.name = value
        changed()
      })}
      ${text('Author', item.author, (value) => {
        item.author = value
        changed()
      })}
      ${text(
        'Licence',
        item.licence,
        (value) => {
          item.licence = value
          changed()
        },
        { placeholder: 'My own work, or the licence of the hack it comes from' },
      )}
      ${area('Notes', item.notes, (value) => {
        item.notes = value
        changed()
      })}
      <div class="row">
        ${lines('Heritages', item.heritages, (value) => {
          item.heritages = value
          changed()
        })}
        ${lines('Backgrounds', item.backgrounds, (value) => {
          item.backgrounds = value
          changed()
        })}
      </div>
    </section>
    <section class="block">
      <h2>Playbooks</h2>
      ${item.playbooks.map((playbook, index) =>
        toggle(
          playbook.id,
          playbook.name || 'Unnamed playbook',
          () => playbookEditor(playbook),
          () => {
            if (!confirm(`Remove the playbook "${playbook.name}"?`)) return
            item.playbooks.splice(index, 1)
            changed()
          },
        ),
      )}
      <button
        type="button"
        @click=${() => {
          const playbook = blankPlaybook()
          item.playbooks.push(playbook)
          open.add(playbook.id)
          changed()
        }}
      >
        Add a playbook
      </button>
    </section>
    <section class="block">
      <h2>Crew types</h2>
      ${item.crewTypes.map((crewType, index) =>
        toggle(
          crewType.id,
          crewType.name || 'Unnamed crew type',
          () => crewTypeEditor(crewType),
          () => {
            if (!confirm(`Remove the crew type "${crewType.name}"?`)) return
            item.crewTypes.splice(index, 1)
            changed()
          },
        ),
      )}
      <button
        type="button"
        @click=${() => {
          const crewType = blankCrewType()
          item.crewTypes.push(crewType)
          open.add(crewType.id)
          changed()
        }}
      >
        Add a crew type
      </button>
    </section>
    <section class="block">
      <h2>Factions</h2>
      ${item.factions.map(
        (faction, index) => html`<div class="entry">
          <div class="row">
            ${text('Name', faction.name, (value) => {
              faction.name = value
              changed()
            })}
            <label class="field"
              ><span>Tier</span
              ><input
                type="number"
                min="0"
                max="6"
                .value=${String(faction.tier)}
                @input=${(event: Event) => {
                  faction.tier = Math.min(
                    6,
                    Math.max(0, Number((event.target as HTMLInputElement).value) || 0),
                  )
                  changed()
                }}
            /></label>
            <label class="field"
              ><span>Hold</span
              ><select
                @change=${(event: Event) => {
                  faction.hold =
                    (event.target as HTMLSelectElement).value === 'weak' ? 'weak' : 'strong'
                  changed()
                }}
              >
                ${option('strong', 'Strong', faction.hold === 'strong')} ${option('weak', 'Weak', faction.hold === 'weak')}
              </select></label
            >
          </div>
          ${area('Notes', faction.notes, (value) => {
            faction.notes = value
            changed()
          })}
          <button
            type="button"
            class="quiet"
            @click=${() => {
              item.factions.splice(index, 1)
              changed()
            }}
          >
            Remove
          </button>
        </div>`,
      )}
      <button
        type="button"
        @click=${() => {
          item.factions.push({ ...blankFaction(), id: newId() })
          changed()
        }}
      >
        Add a faction
      </button>
    </section>
  `
}

function view(): TemplateResult {
  if (!found) return missing('pack')
  return html`<p class="eyebrow">Pack</p>
    <h1>${found.name || 'Untitled pack'}</h1>
    ${readOnly ? readView(found) : editView(found)}`
}

const update = mount(view)
