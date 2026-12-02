import type { StoryObj as Story } from '@storybook/web-components'
import type { SlOption, SlSelect } from '@shoelace-style/shoelace'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { getField } from '../../../tests.js'
import enumStrings from '../../../../shapes/editors/dash/EnumSelect/strings.ttl?raw'
import enumIris from '../../../../shapes/editors/dash/EnumSelect/iris.ttl?raw'
import { expectRdf } from '../../../../test/rdf.js'
import { configure } from '../configure.js'

const meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

async function getSelect(canvasElement: HTMLElement) {
  const { form, editor } = await waitFor(getField(canvasElement))
  const select = await waitFor(() => {
    const select = editor.shadowRoot?.querySelector<SlSelect>('sl-select')
    if (typeof select?.show !== 'function') {
      throw new Error('The Shoelace enum select is not ready')
    }
    return select
  })
  await select.updateComplete
  return { form, select }
}

function expectOptions(select: SlSelect, expected: [value: string, label: string | RegExp][]) {
  return waitFor(async () => {
    const options = select.querySelectorAll<SlOption>('sl-option')
    await expect(options).toHaveLength(expected.length)
    for (const [index, [value, label]] of expected.entries()) {
      await expect(options[index].value).toBe(value)
      await expect(options[index]).toHaveTextContent(label)
    }
  })
}

export const Literals: Story = createStory({
  name: 'Choice of literals',
  shapes: enumStrings,
})(configure)

Literals.play = async ({ canvasElement, step }) => {
  const { form, select } = await getSelect(canvasElement)

  await step('Expect the category select to start empty with three literal choices', async () => {
    await expect(select.value).toBe('')
    await expectOptions(select, [
      ['HTML', 'HTML'],
      ['RDF', 'RDF'],
      ['SPARQL', 'SPARQL'],
    ])
  })

  await step('Select RDF from the category list', async () => {
    await select.show()
    await userEvent.click(within(select).getByText('RDF'))
    await expect(select.value).toBe('RDF')
  })

  await step('Expect schema:category to equal the literal "RDF"', async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.category).term).to.equal(resource.literal('RDF').term)
    })
  })
}

/**
 * Values can also be provided as resources.
 * They must be IRIs, present in the Shapes Graph, and `rdfs:label` property will be used as the option text.
 *
 * Missing labels will be rendered as the IRI itself.
 */
export const Resources: Story = createStory({
  name: 'Choice of IRIs',
  shapes: enumIris,
  customPrefixes: {
    lexvo: 'http://lexvo.org/id/iso639-1/',
  },
})(configure)

Resources.play = async ({ canvasElement, step }) => {
  const { form, select } = await getSelect(canvasElement)
  const germanIri = 'http://lexvo.org/id/iso639-1/de'
  const frenchIri = 'http://lexvo.org/id/iso639-1/fr'

  await step('Expect the empty language select to show labels and the French IRI fallback', async () => {
    await expect(select.value).toBe('')
    await expectOptions(select, [
      ['http://lexvo.org/id/iso639-1/en', 'English'],
      [germanIri, 'German'],
      [frenchIri, 'http://lexvo.org/id/iso639-1/fr'],
    ])
  })

  await step('Select German from the language list', async () => {
    await select.show()
    await userEvent.click(within(select).getByText('German'))
    await expect(select.value).toBe(germanIri)
  })

  await step(`Expect schema:language to equal <${germanIri}>`, async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.language).term).to.equal(resource.namedNode(germanIri).term)
    })
  })
}
