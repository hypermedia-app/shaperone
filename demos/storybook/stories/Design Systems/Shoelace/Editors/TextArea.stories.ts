import type { Meta } from '@storybook/web-components'
import type { SlTextarea } from '@shoelace-style/shoelace'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, fireEvent, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { getField } from '../../../tests.js'
import { configure } from '../configure.js'
import textArea from '../../../../shapes/editors/dash/TextArea/basic.ttl?raw'
import { expectRdf } from '../../../../test/rdf.js'

const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

async function getTextArea(canvasElement: HTMLElement) {
  const { form, property, editor } = await waitFor(getField(canvasElement))
  const textarea = await waitFor(() => {
    const textarea = editor.shadowRoot?.querySelector<SlTextarea>('sl-textarea')
    if (typeof textarea?.value !== 'string') {
      throw new Error('The Shoelace text area is not ready')
    }
    return textarea
  })
  return { form, textarea, label: property.shadowRoot?.querySelector('#label') }
}

/**
 * An empty text area accepts multiline text and stores it as one RDF literal.
 */
export const empty = createStory({
  name: 'Empty',
  shapes: textArea,
})(configure)

empty.play = async ({ canvasElement, step }) => {
  const { form, textarea, label } = await getTextArea(canvasElement)

  await step('Expect the text area to have its shape label and start empty', async () => {
    await expect(label).toHaveTextContent(/^text area$/)
    await expect(textarea.value).toBe('')
  })

  await step('Expect schema:value to have no values initially', async () => {
    await expect(form.resource?.out(schema.value).terms).toEqual([])
  })

  const value = 'First line\nSecond line'
  await step('Enter and commit two lines in the text area', async () => {
    textarea.value = value
    await fireEvent(textarea, new CustomEvent('sl-change'))
  })

  await step('Expect schema:value to contain the two lines and their newline', async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.value).term).to.equal(resource.literal(value).term)
    })
  })
}

/**
 * The text area displays an existing literal and replaces it when a new value is committed.
 */
export const prefilled = createStory({
  name: 'Bound to existing data',
  shapes: textArea,
  data: '<http://example.com/> <http://schema.org/value> "Hello world" .',
  focusNode: 'http://example.com/',
})(configure)

prefilled.play = async ({ canvasElement, step }) => {
  const { form, textarea, label } = await getTextArea(canvasElement)

  await step('Expect the labeled text area to display "Hello world" initially', async () => {
    await expect(label).toHaveTextContent(/^text area$/)
    await waitFor(() => expect(textarea.value).toBe('Hello world'))
  })

  await step('Expect the initial schema:value to equal the literal "Hello world"', async () => {
    const resource = form.resource!
    expectRdf(resource.out(schema.value).term).to.equal(resource.literal('Hello world').term)
  })

  const value = 'Hello again\nGoodbye for now'
  await step('Replace "Hello world" and commit the multiline value', async () => {
    textarea.value = value
    await fireEvent(textarea, new CustomEvent('sl-change'))
  })

  await step('Expect the multiline literal to replace the original schema:value', async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.value).term).to.equal(resource.literal(value).term)
    })
  })
}
