import { createContext } from '@lit/context'
import type { NamedNode } from '@rdfjs/types'
import type { FocusNodeState, PropertyObjectState, PropertyState } from '@shaperone/core/models/forms/index.js'

export interface PropertyContext {
  readonly focusNode: Readonly<FocusNodeState>
  readonly property: Readonly<Omit<PropertyState, 'objects'>> & {
    readonly objects: readonly Readonly<PropertyObjectState>[]
  }
}

export const propertyContext = createContext<PropertyContext>(Symbol('shaperone property'))

export interface ObjectRenderingContext {
  readonly detailNodes: Readonly<Record<string, Readonly<FocusNodeState> | undefined>>
  readonly editorComponents: Readonly<Record<string, { readonly extends?: NamedNode } | undefined>>
}

export const objectRenderingContext = createContext<ObjectRenderingContext>(Symbol('shaperone object rendering'))
