import { createContext } from '@lit/context'
import type { NodeShape } from '@rdfine/shacl'
import type { Term } from '@rdfjs/types'
import type { FocusNodeState, PropertyObjectState } from '@shaperone/core/models/forms/index.js'
import type { PropertyContext } from './propertyContext.js'

export interface EditorContext<T extends Term = Term> extends PropertyContext {
  readonly value: Readonly<PropertyObjectState<T>>
  readonly nodeShape?: NodeShape
  readonly objectNode?: Readonly<FocusNodeState>
}

export const editorContext = createContext<EditorContext | undefined>(Symbol('shaperone editor'))
