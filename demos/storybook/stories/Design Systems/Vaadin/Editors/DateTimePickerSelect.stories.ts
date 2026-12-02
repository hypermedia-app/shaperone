import type { Meta } from '@storybook/web-components'
import { xsd } from '@tpluscode/rdf-ns-builders'
import { expect, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { configure } from '../configure.js'
import { getVaadinControl } from '../tests.js'
import dateTimePicker from '../../../../shapes/editors/dash/DateTimePicker/minimal.ttl?raw'
import { expectRdf } from '../../../../test/rdf.js'

const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

export const empty = createStory({
  name: 'Empty value',
  shapes: dateTimePicker,
  prefixes: ['xsd', 'schema'],
})(configure)

empty.play = async ({ canvasElement, step }) => {
  const { form, control, label } = await getVaadinControl(canvasElement, 'vaadin-date-time-picker')

  await step('Expect the Vaadin date-time picker to display its label and start empty', async () => {
    await waitFor(() => expect(label).toHaveTextContent(/^date time$/))
    await expect(control.value).toBe('')
  })

  const date = '2025-02-14'
  const time = '13:45'
  const dateTime = `${date}T${time}`
  await step(`Enter ${date} and ${time} in the date and time controls`, async () => {
    const datePicker = control.querySelector<HTMLElement & { value: string }>(':scope > [slot="date-picker"]')!
    const timePicker = control.querySelector<HTMLElement & { value: string }>(':scope > [slot="time-picker"]')!
    datePicker.value = date
    timePicker.value = time
    await waitFor(() => expect(control.value).toBe(dateTime))
  })
  await step(`Expect ex:datePicker to include "${dateTime}"^^xsd:dateTime`, async () => {
    await waitFor(async () => {
      const resource = form.resource!
      const predicate = resource.namedNode('http://example.org/datePicker').term
      // The date-time picker emits an empty value during initialization.
      const values = resource.out(predicate).terms.filter(term => term.value !== '')
      await expect(values).toHaveLength(1)
      expectRdf(values[0]).to.equal(resource.literal(dateTime, xsd.dateTime).term)
    })
  })
}
