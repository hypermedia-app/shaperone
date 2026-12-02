import type { Meta } from '@storybook/web-components'
import type { SlDetails, SlInput } from '@shoelace-style/shoelace'
import { turtle } from '@tpluscode/rdf-string'
import { ex } from '@shaperone/testing'
import { rdfs, schema } from '@tpluscode/rdf-ns-builders'
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { getField } from '../../../tests.js'
import { configure } from '../configure.js'
import shNodeShape from '../../../../shapes/editors/dash/Details/sh-node.ttl?raw'
import labelShape from '../../../../shapes/editors/dash/Details/node-label.ttl?raw'
import { expectRdf } from '../../../../test/rdf.js'

/**
 * Renders a child resource wrapped in a collapsible `<sl-details>` element.
 */
const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

async function getDetails(canvasElement: HTMLElement) {
  const { form, editor } = await waitFor(getField(canvasElement))
  const { details, summary } = await waitFor(() => {
    const details = editor.shadowRoot?.querySelector<SlDetails>('sl-details')
    const summary = details?.shadowRoot?.querySelector('summary')
    if (!details || !summary) {
      throw new Error('The details panel summary has not rendered')
    }
    return { details, summary }
  })
  return { form, details, summary }
}

async function getNestedInput(canvasElement: HTMLElement, details: SlDetails) {
  const { editor } = await waitFor(getField(canvasElement, { focusNodeRoot: details }))
  return waitFor(() => {
    const input = editor.shadowRoot?.querySelector<SlInput>('sl-input')
    if (typeof input?.value !== 'string') {
      throw new Error('The nested text input has not rendered')
    }
    return input
  })
}

/**
 * `sh:node` shape will be used, if given. By default,
 * will use the shape's label as the summary of the collapsible panel.
 */
export const shNode = createStory({
  name: 'Shape selected with sh:node',
  shapes: labelShape,
  focusNode: ex.resource,
  data: turtle`${ex.resource} a ${schema.Thing} ; ${schema.value} [ ${schema.name} "John Doe" ] .`,
})(configure)

shNode.play = async ({ canvasElement, step }) => {
  const { form, details, summary } = await getDetails(canvasElement)

  await step('Expect the collapsed panel to show the child shape label', async () => {
    await expect(summary).toHaveTextContent('Child Resource')
    await expect(summary).toHaveAttribute('aria-expanded', 'false')
  })

  await userEvent.click(summary)
  const input = await getNestedInput(canvasElement, details)
  await step('Expect the expanded panel to show the existing child name', async () => {
    await expect(summary).toHaveAttribute('aria-expanded', 'true')
    await expect(input.value).toBe('John Doe')
  })

  input.value = 'Jane Doe'
  await fireEvent(input, new CustomEvent('sl-change'))
  await step('Expect schema:value → schema:name to equal "Jane Doe"', async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.value).out(schema.name).term).to.equal(resource.literal('Jane Doe').term)
    })
  })

  await userEvent.click(summary)
  await step('Expect the panel to collapse with the child shape label', async () => {
    await waitFor(async () => {
      await expect(summary).toHaveAttribute('aria-expanded', 'false')
      await expect(summary.parentElement).not.toHaveAttribute('open')
    })
    await expect(summary).toHaveTextContent('Child Resource')
  })

  await userEvent.click(summary)
  await step('Expect the reopened panel to retain the edited child name', async () => {
    await expect(summary).toHaveAttribute('aria-expanded', 'true')
    const input = await getNestedInput(canvasElement, details)
    await expect(input.value).toBe('Jane Doe')
  })
}

/**
 * If the resource itself has a label, it will be used as the summary of the collapsible panel.
 */
export const instanceLabel = createStory({
  name: 'Instance label',
  shapes: shNodeShape,
  focusNode: ex.resource,
  prefixes: ['schema', 'rdfs'],
  data: turtle`${ex.resource} a ${schema.Thing} ; ${schema.value} [ ${rdfs.label} "John Doe" ] .`,
})(configure)

instanceLabel.play = async ({ canvasElement, step }) => {
  const { form, details, summary } = await getDetails(canvasElement)

  await step('Expect the collapsed panel to show the child resource label', async () => {
    await expect(summary).toHaveTextContent('John Doe')
    await expect(summary).toHaveAttribute('aria-expanded', 'false')
  })

  await userEvent.click(summary)
  const input = await getNestedInput(canvasElement, details)
  await step('Expect the expanded panel to show the existing child label', async () => {
    await expect(summary).toHaveAttribute('aria-expanded', 'true')
    await expect(input.value).toBe('John Doe')
  })

  input.value = 'Jane Doe'
  await fireEvent(input, new CustomEvent('sl-change'))
  await step('Expect schema:value → rdfs:label to equal "Jane Doe"', async () => {
    await waitFor(() => {
      const resource = form.resource!
      expectRdf(resource.out(schema.value).out(rdfs.label).term).to.equal(resource.literal('Jane Doe').term)
    })
  })
  await step('Expect the panel summary to show the edited child label', async () => {
    await waitFor(() => expect(summary).toHaveTextContent('Jane Doe'))
  })
}
