import type { Meta } from '@storybook/web-components'
import { schema, xsd } from '@tpluscode/rdf-ns-builders'
import { expect, userEvent, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { configure } from '../configure.js'
import { expectLiteral, getVaadinControl } from '../tests.js'
import booleanSelect from '../../../../shapes/editors/dash/BooleanSelect/minimal.ttl?raw'
import defaultFalseShape from '../../../../shapes/editors/dash/BooleanSelect/defaultFalse.ttl?raw'

const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

async function openChoices(select: HTMLElement) {
  const overlay = select.shadowRoot!.querySelector('vaadin-select-overlay')!
  await userEvent.click(select.querySelector<HTMLElement>('[slot="value"]')!)
  return waitFor(() => {
    const options = overlay.querySelectorAll('vaadin-item')
    if (options.length === 0) {
      throw new Error('The Vaadin boolean options have not rendered')
    }
    return options
  })
}

/**
 * Without a value, the checkbox is in an indeterminate state
 */
export const empty = createStory({
  name: 'Indeterminate state',
  shapes: booleanSelect,
})(configure)

empty.play = async ({ canvasElement, step }) => {
  const { form, control, label } = await getVaadinControl(canvasElement, 'vaadin-select')

  await step('Expect the labeled boolean select to start empty', async () => {
    await expect(label).toHaveTextContent(/^boolean select$/)
    await expect(control.value).toBe('')
  })
  await step('Expect schema:value to have no values initially', async () => {
    await expect(form.resource?.out(schema.value).terms).toEqual([])
  })

  await step('Expect an empty option and true and false choices, then select true', async () => {
    const options = await openChoices(control)
    await expect(options).toHaveLength(3)
    await expect(options[0]).toBeEmptyDOMElement()
    await expect(options[1]).toHaveTextContent(/^true$/)
    await expect(options[2]).toHaveTextContent(/^false$/)
    await userEvent.click(options[1])
  })
  await step('Expect schema:value to equal "true"^^xsd:boolean', async () => {
    await expectLiteral(form, schema.value, 'true', xsd.boolean)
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
  const { form, control, label } = await getVaadinControl(canvasElement, 'vaadin-select')

  await step('Expect the labeled boolean select to display the default false value', async () => {
    await expect(label).toHaveTextContent(/^boolean select$/)
    await expect(control.value).toBe('false')
  })
  await step('Expect the default schema:value to equal "false"^^xsd:boolean', async () => {
    await expectLiteral(form, schema.value, 'false', xsd.boolean)
  })
}

export const prefilled = createStory({
  name: 'Bound (true)',
  shapes: booleanSelect,
  data: '<http://example.com/> <http://schema.org/value> true .',
  focusNode: 'http://example.com/',
})(configure)

prefilled.play = async ({ canvasElement, step }) => {
  const { form, control } = await getVaadinControl(canvasElement, 'vaadin-select')

  await step('Expect the boolean select to display the existing true value', async () => {
    await expect(control.value).toBe('true')
  })
  await step('Expect the initial schema:value to equal "true"^^xsd:boolean', async () => {
    await expectLiteral(form, schema.value, 'true', xsd.boolean)
  })

  await step('Select false from the boolean choices', async () => {
    const options = await openChoices(control)
    await userEvent.click(options[2])
    await expect(control.value).toBe('false')
  })
  await step('Expect "false"^^xsd:boolean to replace schema:value', async () => {
    await expectLiteral(form, schema.value, 'false', xsd.boolean)
  })
}
