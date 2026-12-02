import type { StoryObj as Story } from '@storybook/web-components'
import type { SlDropdown, SlInput } from '@shoelace-style/shoelace'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { getField } from '../../../tests.js'
import local from '../../../../shapes/editors/dash/AutoComplete/local.ttl?raw'
import clearable from '../../../../shapes/editors/dash/AutoComplete/clearable.ttl?raw'
import { expectRdf } from '../../../../test/rdf.js'
import { configure } from '../configure.js'

const meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

const universityOfCalifornia = 'http://www.wikidata.org/entity/Q184478'

function getInput(editor: Element) {
  return waitFor(async () => {
    const input = editor.shadowRoot?.querySelector<SlInput>('sl-input')
    await expect(input).toBeTruthy()
    return input!
  })
}

/**
 * Similar to the InstancesSelect, but with a search input
 */
export const LocalResources: Story = createStory({
  name: 'Searchable resources',
  shapes: local,
  prefixes: ['rdfs'],
  customPrefixes: {
    wd: 'http://www.wikidata.org/entity/',
  },
})(configure)

LocalResources.play = async ({ canvasElement, step }) => {
  const { form, editor } = await waitFor(getField(canvasElement))
  const input = await getInput(editor)
  const dropdown = await waitFor(async () => {
    const dropdown = editor.shadowRoot?.querySelector<SlDropdown>('sl-dropdown')
    await expect(typeof dropdown?.show).toBe('function')
    return dropdown!
  })

  await input.updateComplete
  input.focus()
  input.value = 'University of C'
  await fireEvent(input, new CustomEvent('sl-input'))

  const menu = await waitFor(async () => {
    await expect(dropdown.open).toBe(true)
    const menu = editor.shadowRoot?.querySelector<HTMLElement>('sl-menu')
    const labels = [...(menu?.querySelectorAll('sl-menu-item') ?? [])].map(item => item.textContent?.trim())
    await expect(labels.sort()).toEqual(['University of California', 'University of Cambridge'])
    return menu!
  })
  await userEvent.click(within(menu).getByText('University of Cambridge'))

  const expectedIri = 'http://www.wikidata.org/entity/Q35794'
  await step(`Expect schema:alumniOf to equal <${expectedIri}>`, async () => {
    await waitFor(async () => {
      const resource = form.resource!
      await expectRdf(resource.out(schema.alumniOf).term).to.equal(resource.namedNode(expectedIri).term)
    })
  })
}

export const ValuePreselected: Story = createStory({
  name: 'Value preselected',
  shapes: local,
  data: '<http://example.com/john> <http://schema.org/alumniOf> <http://www.wikidata.org/entity/Q184478> .',
  focusNode: 'http://example.com/john',
  prefixes: ['rdfs'],
  customPrefixes: {
    ex: 'http://example.com/',
    wd: 'http://www.wikidata.org/entity/',
  },
})(configure)

ValuePreselected.play = async ({ canvasElement, step }) => {
  const { form, editor } = await waitFor(getField(canvasElement))
  const input = await getInput(editor)

  await waitFor(() => expect(input.value).toBe('University of California'))
  await step(`Expect schema:alumniOf to equal <${universityOfCalifornia}>`, async () => {
    const resource = form.resource!
    await expectRdf(resource.out(schema.alumniOf).term).to.equal(resource.namedNode(universityOfCalifornia).term)
  })
}

/**
 * When `sh1:clearable` is set to `true`, the editor show a clear button to unset the property
 */
export const Clearable: Story = createStory({
  name: 'Clearable',
  shapes: clearable,
  data: '<http://example.com/john> <http://schema.org/alumniOf> <http://www.wikidata.org/entity/Q184478> .',
  focusNode: 'http://example.com/john',
  prefixes: ['rdfs'],
  customPrefixes: {
    ex: 'http://example.com/',
    wd: 'http://www.wikidata.org/entity/',
  },
})(configure)

Clearable.play = async ({ canvasElement, step }) => {
  const { form, editor } = await waitFor(getField(canvasElement))
  const input = await getInput(editor)
  await step(`Expect schema:alumniOf to equal <${universityOfCalifornia}>`, async () => {
    const resource = form.resource!
    await expectRdf(resource.out(schema.alumniOf).term).to.equal(resource.namedNode(universityOfCalifornia).term)
  })

  const clearButton = await waitFor(async () => {
    const button = editor.shadowRoot?.querySelector('sl-icon-button#clear')?.shadowRoot?.querySelector('button')
    await expect(button).toBeTruthy()
    return button!
  })

  await userEvent.click(clearButton)

  await waitFor(() => expect(input.value).toBe(''))
  await step('Expect schema:alumniOf to have no values', async () => {
    await waitFor(() => expect(form.resource?.out(schema.alumniOf).terms).toEqual([]))
  })
}
