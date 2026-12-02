import type { SlOption, SlSelect } from '@shoelace-style/shoelace'
import { expect, waitFor } from 'storybook/test'
import { getField } from '../../tests.js'

export async function getSelect(canvasElement: HTMLElement) {
  const { form, editor } = await waitFor(getField(canvasElement))
  const select = await waitFor(() => {
    const select = editor.shadowRoot?.querySelector<SlSelect>('sl-select')
    if (typeof select?.show !== 'function') {
      throw new Error('The Shoelace select is not ready')
    }
    return select
  })
  await select.updateComplete
  return { form, select }
}

export function expectOptions(select: SlSelect, expected: [value: string, label: string | RegExp][]) {
  return waitFor(async () => {
    const options = select.querySelectorAll<SlOption>('sl-option')
    await expect(options).toHaveLength(expected.length)
    for (const [index, [value, label]] of expected.entries()) {
      await expect(options[index].value).toBe(value)
      await expect(options[index]).toHaveTextContent(label)
    }
  })
}
