import type { Meta } from '@storybook/web-components'
import type { SlCheckbox } from '@shoelace-style/shoelace'
import { schema, xsd } from '@tpluscode/rdf-ns-builders'
import { expect, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { getField } from '../../../tests.js'
import { configure } from '../configure.js'
import booleanSelect from '../../../../shapes/editors/dash/BooleanSelect/minimal.ttl?raw'
import defaultFalseShape from '../../../../shapes/editors/dash/BooleanSelect/defaultFalse.ttl?raw'
import { expectRdf } from '../../../../test/rdf.js'

const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

async function getCheckbox(canvasElement: HTMLElement) {
  const { form, editor } = await waitFor(getField(canvasElement))
  const checkbox = await waitFor(() => {
    const checkbox = editor.shadowRoot?.querySelector<SlCheckbox>('sl-checkbox')
    if (typeof checkbox?.checked !== 'boolean') {
      throw new Error('The Shoelace checkbox is not ready')
    }
    return checkbox
  })
  await checkbox.updateComplete
  return { form, checkbox }
}

/**
 * Without a value, the checkbox is in an indeterminate state
 */
export const empty = createStory({
  name: 'Indeterminate state',
  shapes: booleanSelect,
})(configure)

empty.play = async ({ canvasElement, step }) => {
  const { form, checkbox } = await getCheckbox(canvasElement)

  await step('Expect the checkbox to start indeterminate', async () => {
    await expect(checkbox.indeterminate).toBe(true)
  })
  await step('Expect schema:value to have no values', async () => {
    await expect(form.resource?.out(schema.value).terms).toEqual([])
  })

  checkbox.click()
  await step('Expect the checkbox to become checked and determinate', async () => {
    await waitFor(async () => {
      await expect(checkbox.checked).toBe(true)
      await expect(checkbox.indeterminate).toBe(false)
    })
  })
  await step('Expect schema:value to equal "true"^^xsd:boolean', async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.value).term).to.equal(resource.literal('true', xsd.boolean).term)
    })
  })
}

/**
 * Make sure to set `sh:defaultValue false` to render an initially unchecked box
 */
export const defaultFalse = createStory({
  name: 'Undefined state',
  shapes: defaultFalseShape,
})(configure)

defaultFalse.play = async ({ canvasElement, step }) => {
  const { form, checkbox } = await getCheckbox(canvasElement)

  await step('Expect the checkbox to start unchecked and determinate', async () => {
    await expect(checkbox.checked).toBe(false)
    await expect(checkbox.indeterminate).toBe(false)
  })
  await step('Expect the default schema:value to equal "false"^^xsd:boolean', async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.value).term).to.equal(resource.literal('false', xsd.boolean).term)
    })
  })
}

export const prefilled = createStory({
  name: 'Bound (true)',
  shapes: booleanSelect,
  data: '<http://example.com/> <http://schema.org/value> true .',
  focusNode: 'http://example.com/',
})(configure)

prefilled.play = async ({ canvasElement, step }) => {
  const { form, checkbox } = await getCheckbox(canvasElement)

  await step('Expect the checkbox to start checked', async () => {
    await expect(checkbox.checked).toBe(true)
  })
  await step('Expect the initial schema:value to equal "true"^^xsd:boolean', async () => {
    const resource = form.resource!
    expectRdf(resource.out(schema.value).term).to.equal(resource.literal('true', xsd.boolean).term)
  })

  checkbox.click()
  await step('Expect the checkbox to become unchecked', async () => {
    await waitFor(() => expect(checkbox.checked).toBe(false))
  })
  await step('Expect schema:value to equal "false"^^xsd:boolean', async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.value).term).to.equal(resource.literal('false', xsd.boolean).term)
    })
  })
}
