import type { Meta } from '@storybook/web-components'
import type { SlInput } from '@shoelace-style/shoelace'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, fireEvent, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { getField } from '../../../tests.js'
import { configure } from '../configure.js'
import textField from '../../../../shapes/editors/dash/TextField/basic.ttl?raw'
import { expectRdf } from '../../../../test/rdf.js'

const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

async function getTextField(canvasElement: HTMLElement) {
  const { form, property, editor } = await waitFor(getField(canvasElement))
  const input = await waitFor(() => {
    const input = editor.shadowRoot?.querySelector<SlInput>('sl-input')
    if (typeof input?.value !== 'string') {
      throw new Error('The Shoelace text field is not ready')
    }
    return input
  })
  return { form, input, label: property.shadowRoot?.querySelector('#label') }
}

/**
 * An empty text field writes a single RDF literal when the user commits a value.
 */
export const empty = createStory({
  name: 'Empty',
  shapes: textField,
})(configure)

empty.play = async ({ canvasElement, step }) => {
  const { form, input, label } = await getTextField(canvasElement)

  await step('Expect the labeled single-line text field to start empty', async () => {
    await expect(label).toHaveTextContent(/^text field$/)
    await expect(input.type).toBe('text')
    await expect(input.value).toBe('')
  })

  await step('Expect schema:value to have no values initially', async () => {
    await expect(form.resource?.out(schema.value).terms).toEqual([])
  })

  const value = 'A new value'
  await step(`Enter and commit "${value}" in the text field`, async () => {
    input.value = value
    await fireEvent(input, new CustomEvent('sl-change'))
  })

  await step(`Expect schema:value to equal the literal "${value}"`, async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.value).term).to.equal(resource.literal(value).term)
    })
  })
}

/**
 * The text field displays an existing literal and replaces it when the user commits an edit.
 */
export const prefilled = createStory({
  name: 'Bound to existing data',
  shapes: textField,
  data: '<http://example.com/> <http://schema.org/value> "Hello world" .',
  focusNode: 'http://example.com/',
})(configure)

prefilled.play = async ({ canvasElement, step }) => {
  const { form, input, label } = await getTextField(canvasElement)

  await step('Expect the labeled text field to display "Hello world" initially', async () => {
    await expect(label).toHaveTextContent(/^text field$/)
    await waitFor(() => expect(input.value).toBe('Hello world'))
  })

  await step('Expect the initial schema:value to equal the literal "Hello world"', async () => {
    const resource = form.resource!
    expectRdf(resource.out(schema.value).term).to.equal(resource.literal('Hello world').term)
  })

  const value = 'Hello again'
  await step(`Replace "Hello world" with "${value}" and commit the edit`, async () => {
    input.value = value
    await fireEvent(input, new CustomEvent('sl-change'))
  })

  await step(`Expect the literal "${value}" to replace the original schema:value`, async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.value).term).to.equal(resource.literal(value).term)
    })
  })
}
