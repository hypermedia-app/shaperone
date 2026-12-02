import type { ShaperoneForm } from 'shaperone'
import type { Sh1Group } from 'shaperone/components/sh1-group.js'
import type { Sh1Property } from 'shaperone/components/sh1-property.js'
import type { Sh1Object } from 'shaperone/components/sh1-object.js'
import { expect } from 'storybook/test'
import type { Sh1FocusNode } from 'shaperone/components/sh1-focus-node.js'

interface GetFieldArgs {
  focusNodeRoot?: ParentNode
  groupIndex?: number
  propertyIndex?: number
  fieldIndex?: number
}

export function getField(canvasElement: HTMLElement, { focusNodeRoot, fieldIndex = 0, propertyIndex = 0, groupIndex = 0 }: GetFieldArgs = {}) {
  return async () => {
    const form = canvasElement.querySelector<ShaperoneForm>('shaperone-form')!

    const focusNode = (focusNodeRoot ?? form.shadowRoot)?.querySelector<Sh1FocusNode>('sh1-focus-node')
    const group = focusNode?.shadowRoot?.querySelector<Sh1Group>(`sh1-group:nth-child(${groupIndex + 1})`)
    const property = group?.shadowRoot?.querySelector<Sh1Property>(`sh1-property:nth-child(${propertyIndex + 1})`)
    const object = property?.shadowRoot?.querySelector<Sh1Object>(`sh1-object:nth-child(${fieldIndex + 1})`)
    const editor = object?.shadowRoot?.querySelector('[class=editor]')

    await expect(editor).toBeDefined()

    return {
      form,
      focusNode: focusNode!,
      group: group!,
      property: property!,
      object: object!,
      editor: editor!,
    }
  }
}
