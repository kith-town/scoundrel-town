/**
 * What every Build page shares: the starter pack and general upgrades the
 * page was built with, pack lookup, the form helpers, and a tiny render loop.
 * lit-html escapes every value it renders, so user-written and shared text
 * never becomes markup.
 */
import { html, nothing, render, type TemplateResult } from 'lit-html'
import { live } from 'lit-html/directives/live.js'
import type { Check, Entry, Pack, Upgrade } from '../model'
import { type Shared, shareUrl } from '../share'
import { STARTER_ID } from '../starter'
import * as store from '../store'

interface BuildData {
  starter: Pack
  general: Upgrade[]
}

function data(): BuildData {
  const element = document.getElementById('build-data')
  return JSON.parse(element?.textContent ?? '{}') as BuildData
}

const DATA = data()
export const STARTER: Pack = DATA.starter
export const GENERAL_UPGRADES: readonly Upgrade[] = DATA.general

export function packs(): Pack[] {
  return [STARTER, ...store.list('packs')]
}

export function pack(id: string): Pack | undefined {
  return id === STARTER_ID ? STARTER : store.get('packs', id)
}

export function param(name: string): string | null {
  return new URLSearchParams(location.search).get(name)
}

/** A link to a Build page for one saved thing. */
export function href(page: 'pack' | 'character' | 'crew' | 'campaign', id: string): string {
  const section = page === 'campaign' ? 'campaigns' : 'build'
  return `/${section}/${page}/?id=${encodeURIComponent(id)}`
}

/**
 * An option whose selectedness is set as a property and checked against the
 * DOM, so a reused <select> (a list row moved up, a pack switched) shows the
 * state, not the user's earlier pick.
 */
export function option(value: string, label: string, selected: boolean): TemplateResult {
  return html`<option value=${value} .selected=${live(selected)}>${label}</option>`
}

/** Renders `view()` into #app now and again after every `update()`. */
export function mount(view: () => TemplateResult): () => void {
  const root = document.getElementById('app')
  const update = (): void => {
    if (root) render(view(), root)
  }
  update()
  return update
}

export function text(
  label: string,
  value: string,
  set: (value: string) => void,
  options: { list?: string; placeholder?: string } = {},
): TemplateResult {
  return html`<label class="field"
    ><span>${label}</span
    ><input
      type="text"
      .value=${value}
      list=${options.list ?? nothing}
      placeholder=${options.placeholder ?? nothing}
      @input=${(event: Event) => set((event.target as HTMLInputElement).value)}
  /></label>`
}

export function area(
  label: string,
  value: string,
  set: (value: string) => void,
  hint = '',
): TemplateResult {
  return html`<label class="field"
    ><span>${label}</span>${hint ? html`<small>${hint}</small>` : nothing}<textarea
      rows="3"
      .value=${value}
      @input=${(event: Event) => set((event.target as HTMLTextAreaElement).value)}
    ></textarea
  ></label>`
}

/** A list of short strings, edited one per line. */
export function lines(
  label: string,
  value: string[],
  set: (value: string[]) => void,
  hint = '',
): TemplateResult {
  return area(
    label,
    value.join('\n'),
    (next) =>
      set(
        next
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line !== ''),
      ),
    hint || 'One per line.',
  )
}

/** Name-and-text rows (abilities, friends, contacts), each removable. */
export function entries<T extends Entry>(
  label: string,
  list: T[],
  blank: () => T,
  changed: () => void,
  extra?: (entry: T) => TemplateResult,
): TemplateResult {
  return html`<fieldset class="entries">
    <legend>${label}</legend>
    ${list.map(
      (entry, index) => html`<div class="entry">
        ${text('Name', entry.name, (value) => {
          entry.name = value
          changed()
        })}
        ${extra ? extra(entry) : nothing}
        ${area('Text', entry.text, (value) => {
          entry.text = value
          changed()
        })}
        <button
          type="button"
          class="quiet"
          @click=${() => {
            list.splice(index, 1)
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
        list.push(blank())
        changed()
      }}
    >
      Add
    </button>
  </fieldset>`
}

export function checklist(checks: Check[]): TemplateResult {
  const done = checks.filter((check) => check.ok).length
  return html`<aside class="checks" aria-label="Creation steps">
    <p class="eyebrow">${done} of ${checks.length} steps done</p>
    <ol>
      ${checks.map(
        (check) =>
          html`<li class=${check.ok ? 'ok' : 'todo'}>
            <strong>${check.step}</strong>${check.ok ? nothing : html`<span>${check.note}</span>`}
          </li>`,
      )}
    </ol>
  </aside>`
}

/** A button that puts a share link on the clipboard and shows it. */
export function shareButton(
  make: () => Shared,
  state: { link?: string; copied?: boolean },
  update: () => void,
): TemplateResult {
  return html`<button
      type="button"
      @click=${async () => {
        const link = await shareUrl(make(), location.origin)
        state.link = link
        state.copied =
          (await navigator.clipboard?.writeText(link).then(
            () => true,
            () => false,
          )) === true
        update()
      }}
    >
      Share link
    </button>
    ${
      state.link
        ? html`<p class="share">
          ${state.copied ? 'Copied.' : 'Copy this link.'} Anyone with it sees a copy; nothing is stored on a
          server.<br /><input
            type="text"
            readonly
            .value=${state.link}
            @focus=${(event: Event) => (event.target as HTMLInputElement).select()}
          />
        </p>`
        : nothing
    }`
}

export function missing(what: string): TemplateResult {
  return html`<div class="missing">
    <h1>Not found</h1>
    <p>This ${what} isn't saved in this browser. <a href="/build/">Back to Build</a></p>
  </div>`
}
