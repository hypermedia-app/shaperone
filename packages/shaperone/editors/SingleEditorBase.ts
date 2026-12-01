import type { PropertyObjectState } from '@shaperone/core/models/forms/index.js'
import { property } from 'lit/decorators.js'
import { ContextConsumer } from '@lit/context'
import type { SingleEditorComponent } from '@shaperone/core/components.js'
import type { Term } from '@rdfjs/types'
import type { CustomEventTarget } from '../components/events.js'
import { editorContext, type EditorContext } from '../components/editorContext.js'
import { ComponentBase } from './ComponentBase.js'

/**
 * Inherit to implement a `dash:SingleEditor` component rendered as Web Components using [lit](https://lit.dev/)
 */
export class SingleEditorBase<T extends Term = Term> extends ComponentBase implements SingleEditorComponent<T>, CustomEventTarget {
  @property({ type: Object })
  public value!: PropertyObjectState<T>

  constructor() {
    super()
    new ContextConsumer(this, {
      context: editorContext,
      subscribe: true,
      callback: (context) => {
        if (context) {
          const { property, focusNode, value } = context as EditorContext<T>
          this.property = { ...property, objects: [...property.objects] }
          this.focusNode = focusNode
          this.value = value
        }
      },
    })
  }

  setValue(value: Term | string) {
    this.dispatchEvent(new CustomEvent('value-changed', {
      detail: {
        value,
      },
      bubbles: true,
      composed: true,
    }))
  }
}
