import type { StoryObj as Story } from '@storybook/web-components'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, userEvent, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import instances from '../../../../shapes/editors/dash/InstancesSelect/wikidata.ttl?raw'
import { configure } from '../configure.js'
import { expectNativeOptions, getNativeControl } from '../tests.js'
import { expectRdf } from '../../../../test/rdf.js'

const meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

export const Wikidata: Story = createStory({
  name: 'Resources by sh:class',
  shapes: instances,
  prefixes: ['rdfs'],
  customPrefixes: {
    wd: 'http://www.wikidata.org/entity/',
  },
})(configure)

Wikidata.play = async ({ canvasElement, step }) => {
  const { form, control } = await getNativeControl(canvasElement, 'select')
  const harvardIri = 'http://www.wikidata.org/entity/Q13371'

  await step('Expect the alma mater select to start empty with six labeled universities', async () => {
    await expect(control).toHaveValue('')
    await expectNativeOptions(control, [
      ['', ''],
      [harvardIri, 'Harvard University'],
      ['http://www.wikidata.org/entity/Q49108', 'Massachusetts Institute of Technology'],
      ['http://www.wikidata.org/entity/Q1860208', 'National University of Ireland'],
      ['http://www.wikidata.org/entity/Q184478', 'University of California'],
      ['http://www.wikidata.org/entity/Q35794', 'University of Cambridge'],
      ['http://www.wikidata.org/entity/Q34433', 'University of Oxford'],
    ])
  })

  await step('Expect schema:alumniOf to have no values initially', async () => {
    await expect(form.resource?.out(schema.alumniOf).terms).toEqual([])
  })
  await userEvent.selectOptions(control, harvardIri)
  await step(`Expect schema:alumniOf to equal <${harvardIri}>`, async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.alumniOf).term).to.equal(resource.namedNode(harvardIri).term)
    })
  })
}
