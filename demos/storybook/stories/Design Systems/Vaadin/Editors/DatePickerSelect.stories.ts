import type { Meta } from '@storybook/web-components'
import { xsd } from '@tpluscode/rdf-ns-builders'
import { expect } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { configure } from '../configure.js'
import { expectLiteral, getVaadinControl } from '../tests.js'
import datePicker from '../../../../shapes/editors/dash/DatePicker/minimal.ttl?raw'

const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

export const empty = createStory({
  name: 'Empty value',
  shapes: datePicker,
  prefixes: ['xsd', 'schema'],
})(configure)

empty.play = async ({ canvasElement, step }) => {
  const { form, control, label } = await getVaadinControl(canvasElement, 'vaadin-date-picker')

  await step('Expect the Vaadin date picker to display its label and start empty', async () => {
    await expect(label).toHaveTextContent(/^date$/)
    await expect(control.value).toBe('')
  })

  const date = '2025-02-14'
  await step(`Set the date picker to ${date}`, async () => {
    control.value = date
  })
  await step(`Expect ex:datePicker to equal "${date}"^^xsd:date`, async () => {
    const predicate = form.resource!.namedNode('http://example.org/datePicker').term
    await expectLiteral(form, predicate, date, xsd.date)
  })
}
