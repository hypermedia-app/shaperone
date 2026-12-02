import type { SlInput, SlTab, SlTabGroup, SlTabPanel } from '@shoelace-style/shoelace'
import type { ShaperoneForm } from 'shaperone'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, userEvent, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { getField } from '../../../tests.js'
import { configure } from '../configure.js'
import { commitText } from '../tests.js'
import groups from '../../../../shapes/groups.ttl?raw'
import { expectRdf } from '../../../../test/rdf.js'

const meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

/**
 * [Property Groups](https://www.w3.org/TR/shacl/#group) are rendered as tabs
 */
export const empty = createStory({
  name: 'Tabs',
  shapes: groups,
})(configure)

empty.play = async ({ canvasElement, step }) => {
  const { tabGroup, nameTab, contactTab, namePanel, contactPanel } = await waitFor(() => {
    const form = canvasElement.querySelector<ShaperoneForm>('shaperone-form')
    const tabGroup = form?.shadowRoot?.querySelector('sh1-focus-node')?.shadowRoot?.querySelector<SlTabGroup>('sl-tab-group')
    const [nameTab, contactTab] = tabGroup?.querySelectorAll<SlTab>('sl-tab') ?? []
    const [namePanel, contactPanel] = tabGroup?.querySelectorAll<SlTabPanel>('sl-tab-panel') ?? []
    if (typeof tabGroup?.show !== 'function' || !nameTab || !contactTab || !namePanel || !contactPanel) {
      throw new Error('The Shoelace property group tabs are not ready')
    }
    return { tabGroup, nameTab, contactTab, namePanel, contactPanel }
  })

  await step('Expect Name and Contact Details tabs with Name selected initially', async () => {
    await expect(tabGroup.querySelectorAll('sl-tab')).toHaveLength(2)
    await expect(tabGroup.querySelectorAll('sl-tab-panel')).toHaveLength(2)
    await expect(nameTab).toHaveTextContent(/^Name$/)
    await expect(contactTab).toHaveTextContent(/^Contact Details$/)
    await expect(namePanel.name).toBe(nameTab.panel)
    await expect(contactPanel.name).toBe(contactTab.panel)
    await waitFor(async () => {
      await expect(namePanel.active).toBe(true)
      await expect(contactPanel.active).toBe(false)
    })
  })

  await step('Expect the Name panel to contain First Name and Last Name', async () => {
    const first = await waitFor(getField(canvasElement, { groupIndex: 0 }))
    const last = await waitFor(getField(canvasElement, { groupIndex: 0, propertyIndex: 1 }))
    await expect(first.group.shadowRoot?.querySelectorAll('sh1-property')).toHaveLength(2)
    await expect(first.property.shadowRoot?.querySelector('#label')).toHaveTextContent(/^First Name$/)
    await expect(last.property.shadowRoot?.querySelector('#label')).toHaveTextContent(/^Last Name$/)
  })

  await step('Select Contact Details and expect its panel to replace the Name panel', async () => {
    await userEvent.click(contactTab)
    await waitFor(async () => {
      await expect(contactPanel.active).toBe(true)
      await expect(namePanel.active).toBe(false)
    })
  })

  const { form, group, property, editor } = await waitFor(getField(canvasElement, { groupIndex: 1 }))
  const email = await waitFor(() => {
    const input = editor.shadowRoot?.querySelector<SlInput>('sl-input')
    if (typeof input?.value !== 'string') {
      throw new Error('The Email field is not ready')
    }
    return input
  })

  await step('Expect the Contact Details panel to contain only an empty Email field', async () => {
    await expect(group.shadowRoot?.querySelectorAll('sh1-property')).toHaveLength(1)
    await expect(property.shadowRoot?.querySelector('#label')).toHaveTextContent(/^Email$/)
    await expect(email.value).toBe('')
  })

  const address = 'jane@example.org'
  await step(`Commit "${address}" in the Email field`, async () => {
    await commitText(email, address)
  })
  await step(`Expect schema:email to equal the literal "${address}"`, async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.email).term).to.equal(resource.literal(address).term)
    })
  })

  await step('Switch back to Name and expect Contact Details to become inactive', async () => {
    await userEvent.click(nameTab)
    await waitFor(async () => {
      await expect(namePanel.active).toBe(true)
      await expect(contactPanel.active).toBe(false)
    })
  })

  await step('Reopen Contact Details and expect the Email field to retain its value', async () => {
    await userEvent.click(contactTab)
    await waitFor(async () => {
      await expect(contactPanel.active).toBe(true)
      await expect(email.value).toBe(address)
    })
  })
}
