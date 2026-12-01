import type { NamedNode, Term } from '@rdfjs/types'
import type { GraphPointer } from 'clownface'
import type { NodeShape, PropertyGroup, Shape } from '@rdfine/shacl'
import type { FocusNode } from '@shaperone/core'

export type ObjectEdit
  = | { readonly kind: 'set-value', readonly value: Term | GraphPointer | string }
    | { readonly kind: 'clear-value' }
    | { readonly kind: 'remove' }
    | { readonly kind: 'select-editor', readonly editor: NamedNode }
    | { readonly kind: 'initialize-details', readonly focusNode: FocusNode, readonly shape: NodeShape }

export class ObjectEditEvent extends CustomEvent<ObjectEdit & { readonly key: string }> {
  constructor(key: string, edit: ObjectEdit) {
    super('object-edit-requested', {
      detail: { ...edit, key },
      bubbles: true,
      composed: true,
    })
  }
}

export interface CustomEventTarget {
  addEventListener<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (this: CustomEventTarget, ev: HTMLElementEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void

  removeEventListener<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (this: CustomEventTarget, ev: HTMLElementEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void

  dispatchEvent<K extends keyof HTMLElementEventMap>(ev: CustomEvent<HTMLElementEventMap[K]>): boolean
}

declare global {
  interface HTMLElementEventMap {
    'object-edit-requested': ObjectEditEvent

    'value-changed': CustomEvent<{
      value: GraphPointer | Term | string
    }>

    'group-selected': CustomEvent<{
      group: PropertyGroup
    }>

    'shape-selected': CustomEvent<{
      shape: NodeShape
    }>

    'property-hidden': CustomEvent<{
      shape: Shape
    }>

    'property-shown': CustomEvent<{
      shape: Shape
    }>

    'property-cleared': CustomEvent<{
      shape: Shape
    }>

    'editor-selected': CustomEvent<{
      editor: NamedNode
    }>

    'remove-object': CustomEvent<{
      editor: NamedNode
    }>

    'add-object': Event

    'init-object-state': CustomEvent<{
      propertyShape: Term
      focusNode: FocusNode
      shape: NodeShape
    }>

    'property-updated': CustomEvent<{
      focusNode: FocusNode
      parentShape: Term | undefined
      property: Term
      object: string
      newValue: Term | GraphPointer
    }>
  }
}
