import type { StoryObj as Story } from '@storybook/web-components'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, userEvent, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../common.js'
import { getField } from '../../tests.js'
import instances from '../../../shapes/editors/dash/InstancesSelect/wikidata.ttl?raw'
import instancesNoLabels from '../../../shapes/editors/dash/InstancesSelect/no-labels.ttl?raw'
import noLabelsData from '../../../shapes/editors/dash/InstancesSelect/no-labels.data.ttl?raw'
import { configure as configureFetch } from './InstancesSelectEditor/fetch.js'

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
})()

Wikidata.play = async ({ canvasElement }) => {
  const { form, editor } = await waitFor(getField(canvasElement))

  const select = await waitFor(async () => {
    const select = editor.shadowRoot?.querySelector('select')
    await expect(select).toBeTruthy()
    return select!
  })

  await expect([...select.options].map(option => [option.value, option.text.trim()])).toEqual([
    ['', ''],
    ['http://www.wikidata.org/entity/Q13371', 'Harvard University'],
    ['http://www.wikidata.org/entity/Q49108', 'Massachusetts Institute of Technology'],
    ['http://www.wikidata.org/entity/Q1860208', 'National University of Ireland'],
    ['http://www.wikidata.org/entity/Q184478', 'University of California'],
    ['http://www.wikidata.org/entity/Q35794', 'University of Cambridge'],
    ['http://www.wikidata.org/entity/Q34433', 'University of Oxford'],
  ])

  await expect(form.resource?.out(schema.alumniOf).terms).toEqual([])
  await userEvent.selectOptions(select, select.options[1])

  await waitFor(() => expect(form.resource?.out(schema.alumniOf).terms).toMatchObject([
    { termType: 'NamedNode', value: 'http://www.wikidata.org/entity/Q13371' },
  ]))
}

export const WikidataNoLabels: Story = createStory({
  name: 'Resources without labels',
  shapes: instancesNoLabels,
  data: noLabelsData,
  focusNode: 'http://example.org/instance',
  prefixes: ['rdfs', 'schema'],
  customPrefixes: {
    wd: 'http://www.wikidata.org/entity/',
    ex: 'http://example.org/',
  },
})(configureFetch)

WikidataNoLabels.play = async ({ canvasElement }) => {
  const { editor } = await waitFor(getField(canvasElement))

  await waitFor(async () => {
    const select = editor.shadowRoot?.querySelector('select')
    await expect(select?.value).toBe('http://www.wikidata.org/entity/Q184478')

    const choices = [...select!.options].filter(option => option.value)
    await expect(choices).toHaveLength(6)
    for (const option of choices) {
      const label = option.text.trim()
      await expect(label).not.toBe('')
      await expect(label).not.toMatch(/^[a-z][a-z\d+.-]*:/i)
    }
  }, { timeout: 10000 })
}
