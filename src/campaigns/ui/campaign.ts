/** /campaigns/campaign/?id=: one crew's running sheet, clocks, factions and log. */
import { html, nothing, svg, type TemplateResult } from 'lit-html'
import { blankFaction, type Crew, type Faction, newId, type Pack } from '../../build/model'
import * as store from '../../build/store'
import {
  area,
  href,
  missing,
  mount,
  option,
  pack,
  param,
  shareButton,
  text,
} from '../../build/ui/common'
import {
  applyScore,
  atWar,
  type Campaign,
  CLOCK_KINDS,
  CLOCK_SIZES,
  type Clock,
  COIN_CAPACITIES,
  forTable,
  HEAT_LIMIT,
  MAX_TIER,
  MAX_WANTED,
  newClock,
  newScore,
  PLANS,
  REP_LIMIT,
  repLimit,
  type Score,
  STATUS_LEVELS,
  scoreHeat,
} from '../model'

const campaign = store.get('campaigns', param('id') ?? '')
const tableShare: { link?: string; copied?: boolean } = {}
const fullShare: { link?: string; copied?: boolean } = {}
const draft: {
  score: Score
  heat: Parameters<typeof scoreHeat>[0]
  open: boolean
  notice: string
} = {
  score: newScore(),
  heat: { exposure: 2, highProfile: false, hostileTurf: false, atWar: false, killing: false },
  open: false,
  notice: '',
}

function changed(): void {
  if (campaign) store.save('campaigns', campaign)
  update()
}

/** A row of boxes; clicking box n sets the value to n, clicking the last filled one clears it. */
function track(
  label: string,
  count: number,
  value: number,
  set: (value: number) => void,
  limit = count,
) {
  return html`<div class="track">
    <span class="track-label">${label} <span class="muted">${value}/${limit}</span></span>
    <span class="boxes" role="group" aria-label=${`${label}: ${value} of ${limit}`}>
      ${Array.from({ length: count }, (_, index) => {
        const n = index + 1
        return html`<button
          type="button"
          class=${n <= value ? 'box on' : n > limit ? 'box off' : 'box'}
          aria-label=${`Set ${label} to ${n === value ? n - 1 : n}`}
          ?disabled=${n > limit}
          @click=${() => {
            set(n === value ? n - 1 : n)
            changed()
          }}
        ></button>`
      })}
    </span>
  </div>`
}

function stepper(
  label: string,
  value: number,
  min: number,
  max: number,
  set: (value: number) => void,
) {
  return html`<div class="stepper">
    <span class="track-label">${label}</span>
    <button type="button" class="quiet" aria-label=${`Lower ${label}`} ?disabled=${value <= min} @click=${() => {
      set(value - 1)
      changed()
    }}>−</button>
    <strong>${value}</strong>
    <button type="button" class="quiet" aria-label=${`Raise ${label}`} ?disabled=${value >= max} @click=${() => {
      set(value + 1)
      changed()
    }}>+</button>
  </div>`
}

/** A clock drawn as wedges; clicking a wedge fills the clock up to it (or empties it back). */
function clockFace(clock: Clock): TemplateResult {
  const at = (n: number): string => {
    const angle = (n / clock.segments) * 2 * Math.PI - Math.PI / 2
    return `${(50 + 44 * Math.cos(angle)).toFixed(2)} ${(50 + 44 * Math.sin(angle)).toFixed(2)}`
  }
  return html`<svg class="clock-face" viewBox="0 0 100 100" role="img" aria-label=${`${clock.name}: ${clock.filled} of ${clock.segments}`}>
    ${Array.from({ length: clock.segments }, (_, index) => {
      const n = index + 1
      return svg`<path
        d=${`M50 50 L${at(index)} A44 44 0 0 1 ${at(n)} Z`}
        class=${n <= clock.filled ? 'wedge on' : 'wedge'}
        @click=${() => {
          clock.filled = n === clock.filled ? n - 1 : n
          changed()
        }}
      />`
    })}
    ${svg`<circle cx="50" cy="50" r="44" class="rim" />`}
  </svg>`
}

function clockCard(current: Campaign, clock: Clock, index: number): TemplateResult {
  return html`<div class="clock-card">
    ${clockFace(clock)}
    <div class="clock-controls" role="group" aria-label=${`Tick ${clock.name}`}>
      <button type="button" class="quiet" ?disabled=${clock.filled <= 0} @click=${() => {
        clock.filled -= 1
        changed()
      }}>−1</button>
      <span>${clock.filled}/${clock.segments}</span>
      <button type="button" class="quiet" ?disabled=${clock.filled >= clock.segments} @click=${() => {
        clock.filled += 1
        changed()
      }}>+1</button>
    </div>
    ${text('Name', clock.name, (value) => {
      clock.name = value
      changed()
    })}
    <div class="row">
      <label class="field"
        ><span>Kind</span
        ><select @change=${(event: Event) => {
          clock.kind = (event.target as HTMLSelectElement).value
          changed()
        }}>
          ${CLOCK_KINDS.map((kind) => option(kind, kind, kind === clock.kind))}
        </select></label
      >
      <label class="field"
        ><span>Segments</span
        ><select @change=${(event: Event) => {
          clock.segments = Number((event.target as HTMLSelectElement).value)
          clock.filled = Math.min(clock.filled, clock.segments)
          changed()
        }}>
          ${CLOCK_SIZES.map((size) => option(String(size), String(size), size === clock.segments))}
        </select></label
      >
    </div>
    <label class="check"
      ><input type="checkbox" .checked=${clock.gmOnly} @change=${(event: Event) => {
        clock.gmOnly = (event.target as HTMLInputElement).checked
        changed()
      }} />
      GM only (left out of the table's link)</label
    >
    <button type="button" class="quiet" @click=${() => {
      if (!confirm(`Remove the clock "${clock.name}"?`)) return
      current.clocks.splice(index, 1)
      changed()
    }}>Remove</button>
  </div>`
}

function factionRow(current: Campaign, faction: Faction, own: boolean): TemplateResult {
  const status = current.status[faction.id] ?? 0
  return html`<tr>
    <th scope="row">${
      own
        ? text('Name', faction.name, (value) => {
            faction.name = value
            changed()
          })
        : faction.name
    }</th>
    <td>${faction.tier}</td>
    <td>${faction.hold}</td>
    <td>
      <label class="visually-hidden" for=${`status-${faction.id}`}>Status with ${faction.name}</label>
      <select id=${`status-${faction.id}`} @change=${(event: Event) => {
        current.status[faction.id] = Number((event.target as HTMLSelectElement).value)
        changed()
      }}>
        ${[3, 2, 1, 0, -1, -2, -3].map((level) =>
          option(
            String(level),
            `${level > 0 ? '+' : ''}${level} ${STATUS_LEVELS[level]}`,
            level === status,
          ),
        )}
      </select>
    </td>
    <td>${
      own
        ? html`<button type="button" class="quiet" @click=${() => {
            current.factions = current.factions.filter((other) => other.id !== faction.id)
            delete current.status[faction.id]
            changed()
          }}>Remove</button>`
        : nothing
    }</td>
  </tr>`
}

function number(label: string, value: number, max: number, set: (value: number) => void) {
  return html`<label class="field small"
    ><span>${label}</span
    ><input type="number" min="0" max=${max} .value=${String(value)} @input=${(event: Event) => {
      set(Math.min(max, Math.max(0, Number((event.target as HTMLInputElement).value) || 0)))
      update()
    }}
  /></label>`
}

function scoreForm(current: Campaign): TemplateResult {
  const score = draft.score
  const heat = scoreHeat(draft.heat)
  return html`<div class="score-form">
    ${text(
      'Score',
      score.title,
      (value) => {
        score.title = value
      },
      { placeholder: 'What the crew was after' },
    )}
    <div class="row">
      <label class="field"
        ><span>Plan</span
        ><select @change=${(event: Event) => {
          score.plan = (event.target as HTMLSelectElement).value
        }}>
          ${PLANS.map((plan) => option(plan, plan, plan === score.plan))}
        </select></label
      >
      ${text('Detail', score.detail, (value) => {
        score.detail = value
      })}
      ${text(
        'Engagement roll',
        score.engagement,
        (value) => {
          score.engagement = value
        },
        { placeholder: 'e.g. 4/5, risky' },
      )}
    </div>
    <fieldset class="choices">
      <legend>Heat</legend>
      <label class="field"
        ><span>Exposure</span
        ><select @change=${(event: Event) => {
          draft.heat.exposure = Number((event.target as HTMLSelectElement).value) as 0 | 2 | 4 | 6
          update()
        }}>
          ${option('0', '0: smooth and quiet', draft.heat.exposure === 0)}
          ${option('2', '2: contained', draft.heat.exposure === 2)}
          ${option('4', '4: loud and chaotic', draft.heat.exposure === 4)}
          ${option('6', '6: wild', draft.heat.exposure === 6)}
        </select></label
      >
      ${(
        [
          ['highProfile', '+1 high-profile or well-connected target'],
          ['hostileTurf', '+1 on hostile turf'],
          ['atWar', '+1 at war'],
          ['killing', '+2 killing was involved'],
        ] as const
      ).map(
        ([key, label]) => html`<label class="check"
          ><input type="checkbox" .checked=${draft.heat[key]} @change=${(event: Event) => {
            draft.heat[key] = (event.target as HTMLInputElement).checked
            update()
          }} />
          ${label}</label
        >`,
      )}
      <p><strong>${heat} heat</strong></p>
    </fieldset>
    <div class="row">
      ${number('Rep', score.rep, 12, (value) => {
        score.rep = value
      })}
      ${number('Coin', score.coin, 99, (value) => {
        score.coin = value
      })}
    </div>
    ${text('Entanglement', score.entanglement, (value) => {
      score.entanglement = value
    })}
    ${area('Notes', score.notes, (value) => {
      score.notes = value
    })}
    <div class="toolbar">
      <button type="button" @click=${() => {
        const recorded = { ...score, heat }
        const { excessCoin } = applyScore(current, recorded)
        current.log.unshift(recorded)
        draft.score = newScore()
        draft.open = false
        draft.notice =
          excessCoin > 0
            ? `${excessCoin} coin is over the lair's capacity: spend it or share it among the crew.`
            : ''
        changed()
      }}>Record the score</button>
      <button type="button" class="quiet" @click=${() => {
        draft.open = false
        update()
      }}>Cancel</button>
    </div>
  </div>`
}

function sheet(current: Campaign, from: Pack, crew: Crew): TemplateResult {
  const crewType = from.crewTypes.find((item) => item.id === crew.crewTypeId)
  const factions: [Faction, boolean][] = [
    ...from.factions.map((faction): [Faction, boolean] => [faction, false]),
    ...current.factions.map((faction): [Faction, boolean] => [faction, true]),
  ]
  const limit = repLimit(current)
  return html`
    <div class="toolbar">
      <a href="/campaigns/">Back to Campaigns</a>
      <span class="share-group">
        ${shareButton(() => ({ kind: 'campaign', pack: from, crew, campaign: forTable(current) }), tableShare, update)}
        <span class="muted">for the table (no GM-only clocks)</span>
      </span>
      <span class="share-group">
        ${shareButton(() => ({ kind: 'campaign', pack: from, crew, campaign: current }), fullShare, update)}
        <span class="muted">everything, for a co-GM or a backup</span>
      </span>
      <button type="button" class="quiet" @click=${() => {
        if (!confirm(`Delete the campaign ${current.name}? The crew stays.`)) return
        store.remove('campaigns', current.id)
        location.href = '/campaigns/'
      }}>Delete</button>
    </div>

    <section class="block">
      <h2>Crew</h2>
      <p>
        <a href=${href('crew', crew.id)}>${crew.name || 'Unnamed crew'}</a>
        <span class="muted">· ${crewType?.name ?? 'crew type missing'} · ${from.name}</span>
      </p>
      ${text('Campaign name', current.name, (value) => {
        current.name = value
        changed()
      })}
      <div class="row stats-row">
        ${stepper('Tier', current.tier, 0, MAX_TIER, (value) => {
          current.tier = value
        })}
        <label class="field small"
          ><span>Hold</span
          ><select @change=${(event: Event) => {
            current.hold = (event.target as HTMLSelectElement).value === 'weak' ? 'weak' : 'strong'
            changed()
          }}>
            ${option('strong', 'Strong', current.hold === 'strong')} ${option('weak', 'Weak', current.hold === 'weak')}
          </select></label
        >
        ${stepper('Turf', current.turf, 0, 6, (value) => {
          current.turf = value
          current.rep = Math.min(current.rep, repLimit(current))
        })}
        <label class="field small"
          ><span>Coin capacity</span
          ><select @change=${(event: Event) => {
            current.coinCapacity = Number((event.target as HTMLSelectElement).value)
            current.coin = Math.min(current.coin, current.coinCapacity)
            changed()
          }}>
            ${COIN_CAPACITIES.map((size) => option(String(size), `${size}${size > 4 ? ' (vault)' : ''}`, size === current.coinCapacity))}
          </select></label
        >
      </div>
      ${track(
        'Rep',
        REP_LIMIT,
        current.rep,
        (value) => {
          current.rep = value
        },
        limit,
      )}
      ${limit < REP_LIMIT ? html`<p class="muted small-note">Each turf takes one rep box: ${limit} to advance.</p>` : nothing}
      ${track('Heat', HEAT_LIMIT, current.heat, (value) => {
        current.heat = value
      })}
      ${track('Wanted', MAX_WANTED, current.wanted, (value) => {
        current.wanted = value
      })}
      ${track('Coin', current.coinCapacity, current.coin, (value) => {
        current.coin = value
      })}
      ${
        atWar(current)
          ? html`<p class="warning">At war: +1 heat from scores, hold drops by one while it lasts, one downtime activity each.</p>`
          : nothing
      }
      ${
        crewType
          ? html`<details>
            <summary>Ability and upgrades</summary>
            <p><strong>${crew.ability}</strong> ${crewType.abilities.find((ability) => ability.name === crew.ability)?.text ?? ''}</p>
            <p class="muted">Upgrades: ${[...crewType.startingUpgrades, ...crew.upgrades].join(', ') || 'none'}</p>
          </details>`
          : nothing
      }
    </section>

    <section class="block">
      <h2>Cohorts</h2>
      ${current.cohorts.map(
        (cohort, index) => html`<div class="entry row">
          ${text('Name', cohort.name, (value) => {
            cohort.name = value
            changed()
          })}
          <label class="field small"
            ><span>Kind</span
            ><select @change=${(event: Event) => {
              cohort.kind =
                (event.target as HTMLSelectElement).value === 'expert' ? 'expert' : 'gang'
              changed()
            }}>
              ${option('gang', 'Gang', cohort.kind === 'gang')} ${option('expert', 'Expert', cohort.kind === 'expert')}
            </select></label
          >
          ${text(
            'Type',
            cohort.type,
            (value) => {
              cohort.type = value
              changed()
            },
            {
              placeholder:
                cohort.kind === 'gang' ? 'Adepts, rooks, rovers, skulks, thugs' : 'Their expertise',
            },
          )}
          ${text('Edges, flaws, harm', cohort.notes, (value) => {
            cohort.notes = value
            changed()
          })}
          <button type="button" class="quiet" @click=${() => {
            current.cohorts.splice(index, 1)
            changed()
          }}>Remove</button>
        </div>`,
      )}
      <button type="button" @click=${() => {
        current.cohorts.push({ id: newId(), name: '', kind: 'gang', type: '', notes: '' })
        changed()
      }}>Add a cohort</button>
    </section>

    <section class="block">
      <h2>Clocks</h2>
      <div class="clocks">${current.clocks.map((clock, index) => clockCard(current, clock, index))}</div>
      <button type="button" @click=${() => {
        current.clocks.push(newClock())
        changed()
      }}>Add a clock</button>
    </section>

    <section class="block">
      <h2>Factions</h2>
      ${
        factions.length === 0
          ? html`<p class="muted">The pack has no factions. Add the ones this campaign meets.</p>`
          : html`<div class="table-scroll"><table class="factions">
            <thead><tr><th scope="col">Faction</th><th scope="col">Tier</th><th scope="col">Hold</th><th scope="col">Status</th><th scope="col"></th></tr></thead>
            <tbody>${factions.map(([faction, own]) => factionRow(current, faction, own))}</tbody>
          </table></div>`
      }
      <button type="button" @click=${() => {
        current.factions.push(blankFaction())
        changed()
      }}>Add a faction</button>
    </section>

    <section class="block">
      <h2>Scores and downtime</h2>
      ${draft.notice ? html`<p class="warning">${draft.notice}</p>` : nothing}
      ${
        draft.open
          ? scoreForm(current)
          : html`<div class="toolbar">
            <button type="button" @click=${() => {
              draft.open = true
              draft.notice = ''
              draft.heat.atWar = atWar(current)
              update()
            }}>Record a score</button>
            <button type="button" class="quiet" @click=${() => {
              current.log.unshift({ id: newId(), kind: 'downtime', title: 'Downtime', notes: '' })
              changed()
            }}>Add downtime notes</button>
          </div>`
      }
      <ol class="log">
        ${current.log.map(
          (entry, index) => html`<li class="log-entry">
            ${
              entry.kind === 'score'
                ? html`<p>
                  <strong>${entry.title || 'A score'}</strong>
                  <span class="muted">${entry.plan}${entry.detail ? `: ${entry.detail}` : ''}${entry.engagement ? ` · engagement ${entry.engagement}` : ''}</span>
                </p>
                <p class="stats">
                  <span>+${entry.rep} rep</span><span>+${entry.coin} coin</span><span>+${entry.heat} heat</span>
                </p>
                ${entry.entanglement ? html`<p>Entanglement: ${entry.entanglement}</p>` : nothing}
                ${entry.notes ? html`<p>${entry.notes}</p>` : nothing}`
                : html`${text('Downtime', entry.title, (value) => {
                    entry.title = value
                    changed()
                  })}
                ${area('What each scoundrel did', entry.notes, (value) => {
                  entry.notes = value
                  changed()
                })}`
            }
            <button type="button" class="quiet" @click=${() => {
              if (!confirm('Remove this entry? The crew sheet keeps its numbers.')) return
              current.log.splice(index, 1)
              changed()
            }}>Remove</button>
          </li>`,
        )}
      </ol>
    </section>

    <section class="block">
      <h2>Notes</h2>
      ${area('GM notes', current.notes, (value) => {
        current.notes = value
        changed()
      })}
    </section>
  `
}

function view(): TemplateResult {
  if (!campaign) return missing('campaign')
  const from = pack(campaign.packId)
  const crew = store.get('crews', campaign.crewId)
  return html`<p class="eyebrow">Campaign · ${from?.name ?? 'missing pack'}</p>
    <h1>${campaign.name || 'New campaign'}</h1>
    ${
      from && crew
        ? sheet(campaign, from, crew)
        : html`<p>This campaign's crew or pack is no longer saved in this browser. <a href="/campaigns/">Back to Campaigns</a></p>`
    }`
}

const update = mount(view)
