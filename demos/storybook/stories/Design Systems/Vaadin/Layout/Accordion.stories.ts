import type { ShaperoneForm } from 'shaperone'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, userEvent, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import groups from '../../../../shapes/groups.ttl?raw'
import { commitNativeText, expectLiteral, getNativeControl } from '../tests.js'
import { configure } from './configure.js'

const meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

/**
 * [Property Groups](https://www.w3.org/TR/shacl/#group) are rendered as an accordion element
 */
export const example = createStory({
  name: 'Accordion',
  shapes: groups,
})(configure)

example.play = async ({ canvasElement, step }) => {
  const { accordion, namePanel, contactPanel, nameSummary, contactSummary } = await waitFor(() => {
    const form = canvasElement.querySelector<ShaperoneForm>('shaperone-form')
    const accordion = form?.shadowRoot?.querySelector('sh1-focus-node')?.shadowRoot?.querySelector('vaadin-accordion')
    const [namePanel, contactPanel] = accordion?.querySelectorAll<HTMLElement & { opened: boolean }>('vaadin-accordion-panel') ?? []
    const nameSummary = namePanel?.shadowRoot?.querySelector<HTMLElement>('[part="summary"]')
    const contactSummary = contactPanel?.shadowRoot?.querySelector<HTMLElement>('[part="summary"]')
    if (!accordion || !nameSummary || !contactSummary) {
      throw new Error('The Vaadin accordion summaries have not rendered')
    }
    return { accordion, namePanel, contactPanel, nameSummary, contactSummary }
  })

  await step('Expect both Name and Contact Details to start collapsed', async () => {
    await expect(accordion.querySelectorAll('vaadin-accordion-panel')).toHaveLength(2)
    await expect(namePanel.querySelector('[slot="summary"]')).toHaveTextContent(/^Name$/)
    await expect(contactPanel.querySelector('[slot="summary"]')).toHaveTextContent(/^Contact Details$/)
    await waitFor(async () => {
      await expect(namePanel.opened).toBe(false)
      await expect(contactPanel.opened).toBe(false)
    })
  })

  await step('Expand Name and expect First Name and Last Name fields', async () => {
    await userEvent.click(nameSummary)
    await waitFor(() => expect(namePanel.opened).toBe(true))
    const { property: first, group } = await getNativeControl(canvasElement, 'input')
    const { property: last } = await getNativeControl(canvasElement, 'input', { propertyIndex: 1 })
    await expect(group.shadowRoot?.querySelectorAll('sh1-property')).toHaveLength(2)
    await expect(first.shadowRoot?.querySelector('label')).toHaveTextContent(/^First Name$/)
    await expect(last.shadowRoot?.querySelector('label')).toHaveTextContent(/^Last Name$/)
  })

  await step('Expand Contact Details and expect Name to collapse', async () => {
    await userEvent.click(contactSummary)
    await waitFor(async () => {
      await expect(contactPanel.opened).toBe(true)
      await expect(namePanel.opened).toBe(false)
    })
  })

  const { form, control: email, property, group } = await getNativeControl(canvasElement, 'input', { groupIndex: 1 })
  await step('Expect Contact Details to contain only an empty Email field', async () => {
    await expect(group.shadowRoot?.querySelectorAll('sh1-property')).toHaveLength(1)
    await expect(property.shadowRoot?.querySelector('label')).toHaveTextContent(/^Email$/)
    await expect(email).toHaveValue('')
  })

  const address = 'jane@example.org'
  await step(`Commit "${address}" in the Email field`, async () => {
    await commitNativeText(email, address)
  })
  await step(`Expect schema:email to equal the literal "${address}"`, async () => {
    await expectLiteral(form, schema.email, address)
  })

  await step('Collapse and reopen Contact Details and expect Email to retain its value', async () => {
    await userEvent.click(contactSummary)
    await waitFor(() => expect(contactPanel.opened).toBe(false))
    await userEvent.click(contactSummary)
    await waitFor(() => expect(contactPanel.opened).toBe(true))
    const { control } = await getNativeControl(canvasElement, 'input', { groupIndex: 1 })
    await expect(control).toHaveValue(address)
  })
}
