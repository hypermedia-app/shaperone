import type { StoryObj as Story } from '@storybook/web-components'
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test'
import { schema } from '@tpluscode/rdf-ns-builders'
import type { ShaperoneForm } from 'shaperone'
import firstLast from '../shapes/simple/first-last.ttl?raw'
import unrestricted from '../shapes/simple/unrestricted.ttl?raw'
import johnDoe from '../data/simple/john-doe.ttl?raw'
import datatypes from '../shapes/simple/datatypes.ttl?raw'
import { render } from './render.js'
import { defaultMeta } from './common.js'

/**
 * The examples below demonstrate the basic usage of the `shaperone-form` component, without any customisation.
 */
const meta = {
  ...defaultMeta,
  parameters: {
    // The RDF preview can finish serializing after Vitest unmounts the story.
    formOnly: import.meta.env.MODE === 'test',
  },
}

export default meta

/**
 * Without setting the data graph, the form will be empty and a `<>` IRI used for focus node.
 */
export const EmptyDataGraph: Story = {
  name: 'Empty data graph',
  tags: ['test'],
  args: {
    shapes: firstLast,
    shape: 'http://example.org/PersonShape',
  },
  render,
  async play({ canvasElement }) {
    const form = canvasElement.querySelector<ShaperoneForm>('shaperone-form')!
    const findInput = (label: string) => waitFor(() => {
      const group = form.shadowRoot?.querySelector('sh1-focus-node')
        ?.shadowRoot?.querySelector('sh1-group')
      const fields = group?.shadowRoot?.querySelectorAll('sh1-property') ?? []
      const field = Array.from(fields).find(field => field.shadowRoot?.querySelector('label')?.textContent?.trim() === label)
      const input = field?.shadowRoot?.querySelector('sh1-object')
        ?.shadowRoot?.querySelector('dash-text-field')?.shadowRoot?.querySelector('input')
      if (!input) {
        throw new Error(`The ${label} editor did not render`)
      }
      return input
    })

    const firstName = await findInput('First Name')
    await expect(form.resource?.dataset.size).toBe(0)
    await userEvent.type(firstName, 'Jane')
    await userEvent.tab()
    await userEvent.type(await findInput('Last Name'), 'Doe')
    await userEvent.tab()

    await waitFor(async () => {
      const { resource } = form
      await expect(resource?.dataset.size).toBe(2)
      await expect(resource?.out(schema.givenName).terms).toEqual(resource?.literal('Jane').terms)
      await expect(resource?.out(schema.familyName).terms).toEqual(resource?.literal('Doe').terms)
    })
  },
}

/**
 * Given a resource ([Focus Node](https://www.w3.org/TR/shacl/#focusNodes)) from the data graph,
 * the form will be prepopulated with the data. The shape is selected based on its [targets](https://www.w3.org/TR/shacl/#targets).
 */
export const DataGraph: Story = {
  name: 'Existing data graph',
  tags: ['test'],
  args: {
    shapes: firstLast,
    data: johnDoe,
    focusNode: 'http://example.org/john',
  },
  render,
  async play({ canvasElement }) {
    const form = canvasElement.querySelector<ShaperoneForm>('shaperone-form')!
    const firstName = await waitFor(() => {
      const group = form.shadowRoot?.querySelector('sh1-focus-node')
        ?.shadowRoot?.querySelector('sh1-group')
      const fields = group?.shadowRoot?.querySelectorAll('sh1-property') ?? []
      const inputs = Array.from(fields, field => field.shadowRoot?.querySelector('sh1-object')
        ?.shadowRoot?.querySelector('dash-text-field')?.shadowRoot?.querySelector('input'))
      const input = inputs.find(input => input?.value === 'John')
      if (!input) {
        throw new Error('The first-name editor did not render with its RDF value')
      }
      return input
    })

    await userEvent.type(firstName, 'Jane', {
      initialSelectionStart: 0,
      initialSelectionEnd: firstName.value.length,
    })
    await userEvent.tab()

    await waitFor(() => expect(form.resource?.out(schema.givenName).value).toBe('Jane'))
  },
}

/**
 * Properties without `sh:minCount` or `sh:maxCount` constraints let users
 * add and remove values.
 */
export const UnrestrictedProperties: Story = {
  name: 'Unrestricted property counts',
  tags: ['test'],
  args: {
    shapes: unrestricted,
    data: johnDoe,
    focusNode: 'http://example.org/john',
  },
  render,
  async play({ canvasElement }) {
    const form = canvasElement.querySelector<ShaperoneForm>('shaperone-form')!
    const predicates = [
      schema.givenName,
      schema.familyName,
      schema.jobTitle,
    ]
    const properties = await waitFor(async () => {
      const group = form.shadowRoot?.querySelector('sh1-focus-node')
        ?.shadowRoot?.querySelector('sh1-group')
      const fields = group?.shadowRoot?.querySelectorAll('sh1-property') ?? []
      await expect(fields).toHaveLength(predicates.length)
      return fields
    })

    const value = 'Test value'
    for (const [index, property] of [...properties].entries()) {
      const root = property.shadowRoot!
      const predicate = predicates[index]
      const originalValues = form.resource!.out(predicate).values
      const fieldCount = root.querySelectorAll('sh1-object').length
      const addButton = root.querySelector('sh1-button[kind="add-object"]')!
      await userEvent.click(addButton)

      const { field, input } = await waitFor(() => {
        const field = root.querySelectorAll('sh1-object')[fieldCount]
        const input = field?.shadowRoot?.querySelector('dash-text-field')?.shadowRoot?.querySelector('input')
        if (!input) {
          throw new Error(`The new ${predicate.value} input did not render`)
        }
        return { field, input }
      })
      await fireEvent.input(input, { target: { value } })
      await fireEvent.blur(input)
      await waitFor(() => expect(form.resource!.out(predicate).values).toContain(value))

      const removeButton = field.shadowRoot!.querySelector('sh1-button[kind="remove-object"]')!.shadowRoot!.querySelector('button')!
      await userEvent.click(removeButton)
      await waitFor(async () => {
        await expect(root.querySelectorAll('sh1-object')).toHaveLength(fieldCount)
        await expect(form.resource!.out(predicate).values).toEqual(originalValues)
      })
    }
  },
}

/**
 * Editors are selected automatically based on the datatype and other characteristics of the property.
 */
export const Datatypes: Story = {
  name: 'Datatypes',
  args: {
    shapes: datatypes,
    prefixes: 'schema,xsd,rdf',
  },
  render,
  async play({ canvasElement }) {
    const form = canvasElement.querySelector<ShaperoneForm>('shaperone-form')!

    const properties = [...await waitFor(async () => {
      const group = form.shadowRoot?.querySelector('sh1-focus-node')
        ?.shadowRoot?.querySelector('sh1-group')
      const fields = group?.shadowRoot?.querySelectorAll('sh1-property') ?? []
      await expect(fields).toHaveLength(3)
      return fields
    })]

    for (const property of properties) {
      const root = property.shadowRoot
        ?.querySelector('sh1-object')?.shadowRoot
        ?.querySelector('[class=editor]')

      await expect(root).not.toBeNull()
    }

    const first = properties[0].shadowRoot
      ?.querySelector('sh1-object')?.shadowRoot
      ?.querySelector('[class=editor]')

    await expect(first?.tagName).toEqual('DASH-TEXT-FIELD-WITH-LANG')

    const second = properties[1].shadowRoot
      ?.querySelector('sh1-object')?.shadowRoot
      ?.querySelector('[class=editor]')

    await expect(second?.tagName).toEqual('DASH-TEXT-FIELD')
    await expect(second?.shadowRoot?.querySelector('input')).toHaveAttribute('type', 'number')

    const third = properties[2].shadowRoot
      ?.querySelector('sh1-object')?.shadowRoot
      ?.querySelector('[class=editor]')

    await expect(third?.tagName).toEqual('DASH-TEXT-FIELD')
    await expect(third?.shadowRoot?.querySelector('input')).toHaveAttribute('type', 'number')
  },
}
