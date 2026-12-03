import type { SlInput, SlOption, SlSelect, SlTextarea } from '@shoelace-style/shoelace'
import type { ShaperoneForm } from 'shaperone'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, fireEvent, waitFor } from 'storybook/test'
import { getField } from '../../tests.js'
import { expectRdf } from '../../../test/rdf.js'

export async function getSelect(canvasElement: HTMLElement) {
  const { form, editor } = await waitFor(getField(canvasElement))
  const select = await waitFor(() => {
    const select = editor.shadowRoot?.querySelector<SlSelect>('sl-select')
    if (typeof select?.show !== 'function') {
      throw new Error('The Shoelace select is not ready')
    }
    return select
  })
  await select.updateComplete
  return { form, select }
}

export function expectOptions(select: SlSelect, expected: [value: string, label: string | RegExp][]) {
  return waitFor(async () => {
    const options = select.querySelectorAll<SlOption>('sl-option')
    await expect(options).toHaveLength(expected.length)
    for (const [index, [value, label]] of expected.entries()) {
      await expect(options[index].value).toBe(value)
      await expect(options[index]).toHaveTextContent(label)
    }
  })
}

interface TextControls {
  'dash-text-area': SlTextarea
  'dash-text-field': SlInput
}

interface LanguageControls {
  'sl-input': SlInput
  'sl-select': SlSelect
}

const textControlTags = {
  'dash-text-area': 'sl-textarea',
  'dash-text-field': 'sl-input',
}

export async function getLanguageField<T extends keyof TextControls, L extends keyof LanguageControls>(
  canvasElement: HTMLElement, textEditorTag: T, languageTag: L,
) {
  const { form, property, editor } = await waitFor(getField(canvasElement))
  return waitFor(() => {
    const field = editor.querySelector(textEditorTag)?.shadowRoot?.querySelector<TextControls[T]>(textControlTags[textEditorTag])
    const language = editor.shadowRoot?.querySelector<LanguageControls[L]>(languageTag)
    const fieldLabel = property.shadowRoot?.querySelector('#label')
    const languageLabel = language?.shadowRoot?.querySelector('[part="form-control-label"]')
    if (typeof field?.value !== 'string' || !language || !fieldLabel || !languageLabel) {
      throw new Error('The Shoelace text and language controls are not ready')
    }
    return { form, field, language, fieldLabel, languageLabel }
  })
}

export async function commitText(input: SlInput | SlTextarea, value: string) {
  input.value = value
  await fireEvent(input, new CustomEvent('sl-change'))
}

export function expectLanguageValue(form: ShaperoneForm, value: string, language: string) {
  return waitFor(() => {
    const resource = form.resource!
    expectRdf(resource.out(schema.value).term).to.equal(resource.literal(value, language).term)
  })
}
