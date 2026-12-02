import type { StoryObj as Story } from '@storybook/web-components'
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test'
import { schema } from '@tpluscode/rdf-ns-builders'
import firstLast from '../shapes/simple/first-last.ttl?raw'
import unrestricted from '../shapes/simple/unrestricted.ttl?raw'
import johnDoe from '../data/simple/john-doe.ttl?raw'
import datatypes from '../shapes/simple/datatypes.ttl?raw'
import { render } from './render.js'
import { defaultMeta } from './common.js'
import { getField } from './tests.js'

/**
 * The examples below demonstrate the basic usage of the `shaperone-form` component, without any customisation.
 */
const meta = {
  ...defaultMeta,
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
    const { form, editor: firstName } = await waitFor(getField(canvasElement))
    const { editor: lastName } = await waitFor(getField(canvasElement, { propertyIndex: 1 }))

    await expect(form.resource?.dataset.size).toBe(0)
    await userEvent.type(firstName.shadowRoot!.querySelector('input')!, 'Jane')
    await userEvent.tab()
    await userEvent.type(lastName.shadowRoot!.querySelector('input')!, 'Doe')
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
    const { form, editor } = await waitFor(getField(canvasElement))
    const firstName = editor.shadowRoot!.querySelector('input')!

    await expect(firstName).toHaveValue('John')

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
    const { form, group } = await waitFor(getField(canvasElement))
    const predicates = [
      schema.givenName,
      schema.familyName,
      schema.jobTitle,
    ]
    const properties = [...group.shadowRoot!.querySelectorAll('sh1-property')]
    await expect(properties).toHaveLength(predicates.length)

    const value = 'Test value'
    for (const [propertyIndex, property] of properties.entries()) {
      const root = property.shadowRoot!
      const predicate = predicates[propertyIndex]
      const originalValues = form.resource!.out(predicate).values
      const fieldCount = root.querySelectorAll('sh1-object').length
      const addButton = root.querySelector('sh1-button[kind="add-object"]')!
      await userEvent.click(addButton)

      const { object, editor } = await waitFor(getField(canvasElement, { propertyIndex, fieldIndex: fieldCount }))
      const input = editor.shadowRoot!.querySelector('input')!
      await fireEvent.input(input, { target: { value } })
      await fireEvent.blur(input)
      await waitFor(() => expect(form.resource!.out(predicate).values).toContain(value))

      const removeButton = object.shadowRoot!.querySelector('sh1-button[kind="remove-object"]')!.shadowRoot!.querySelector('button')!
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
    const { group, editor: name } = await waitFor(getField(canvasElement))
    await expect(group.shadowRoot!.querySelectorAll('sh1-property')).toHaveLength(3)
    await expect(name.tagName).toBe('DASH-TEXT-FIELD-WITH-LANG')

    for (const propertyIndex of [1, 2]) {
      const { editor } = await waitFor(getField(canvasElement, { propertyIndex }))
      await expect(editor.tagName).toBe('DASH-TEXT-FIELD')
      await expect(editor.shadowRoot?.querySelector('input')).toHaveAttribute('type', 'number')
    }
  },
}
