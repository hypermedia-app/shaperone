import type { StoryObj as Story } from '@storybook/web-components'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, userEvent, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import enumStrings from '../../../../shapes/editors/dash/EnumSelect/strings.ttl?raw'
import enumIris from '../../../../shapes/editors/dash/EnumSelect/iris.ttl?raw'
import { configure } from '../configure.js'
import { expectLiteral, expectNativeOptions, getNativeControl } from '../tests.js'
import { expectRdf } from '../../../../test/rdf.js'

const meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta
export const Literals: Story = createStory({
  name: 'Choice of literals',
  shapes: enumStrings,
})(configure)

Literals.play = async ({ canvasElement, step }) => {
  const { form, control } = await getNativeControl(canvasElement, 'select')

  await step('Expect the category select to start empty with three literal choices', async () => {
    await expect(control).toHaveValue('')
    await expectNativeOptions(control, [['', ''], ['HTML', 'HTML'], ['RDF', 'RDF'], ['SPARQL', 'SPARQL']])
  })

  await userEvent.selectOptions(control, 'RDF')
  await step('Expect schema:category to equal the literal "RDF"', async () => {
    await expectLiteral(form, schema.category, 'RDF')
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
  const { form, control } = await getNativeControl(canvasElement, 'select')
  const germanIri = 'http://lexvo.org/id/iso639-1/de'
  const frenchIri = 'http://lexvo.org/id/iso639-1/fr'

  await step('Expect the language select to show English, German, and the French IRI fallback', async () => {
    await expect(control).toHaveValue('')
    await expectNativeOptions(control, [
      ['', ''],
      ['http://lexvo.org/id/iso639-1/en', 'English'],
      [germanIri, 'German'],
      [frenchIri, frenchIri],
    ])
  })

  await userEvent.selectOptions(control, germanIri)
  await step(`Expect schema:language to equal <${germanIri}>`, async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.language).term).to.equal(resource.namedNode(germanIri).term)
    })
  })
}
