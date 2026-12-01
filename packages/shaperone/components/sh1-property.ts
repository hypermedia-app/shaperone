import type { FocusNodeState, PropertyObjectState, PropertyState } from '@shaperone/core/models/forms/index.js'
import { css, html, type PropertyValues } from 'lit'
import { ContextProvider } from '@lit/context'
import { Environment } from 'lit-rdf/controllers.js'
import { property } from 'lit/decorators.js'
import { localizedLabel } from '@rdfjs-elements/lit-helpers/localizedLabel.js'
import { sh } from '@tpluscode/rdf-ns-builders'
import type { ShaperoneEnvironment } from '@shaperone/core/env.js'
import ShaperoneElementBase from './ShaperoneElementBase.js'
import type { ObjectEditEvent } from './events.js'
import { propertyContext as context } from './propertyContext.js'

export class Sh1Property extends ShaperoneElementBase {
  private readonly environment = new Environment<ShaperoneEnvironment>(this)
  private readonly propertyContext = new ContextProvider(this, { context })

  static get styles() {
    return css`
      :host {
        display: flex;
        align-content: space-between;
      }

      .label {
        flex: 1;
      }

      .objects {
        text-align: end;
      }

      :host(:not([can-add])) #add-object {
        display: none;
      }
    `
  }

  @property({ type: Object })
  public focusNode!: FocusNodeState

  @property({ type: Object })
  public property!: PropertyState

  constructor() {
    super()

    this.addEventListener('add-object', this.onAddObject.bind(this))
    this.addEventListener('multi-editors-selected', this.onSwitchToMultiEditor.bind(this))
    this.addEventListener('single-editors-selected', this.onSwitchToSingleEditors.bind(this))
    this.addEventListener('object-edit-requested', this.onObjectEdit.bind(this))
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    if (changedProperties.has('property') || changedProperties.has('focusNode')) {
      this.propertyContext.setValue({ property: this.property, focusNode: this.focusNode })
    }
  }

  private onObjectEdit(event: ObjectEditEvent) {
    event.stopPropagation()
    const edit = event.detail
    const object = this.property.objects.find(object => object.key === edit.key)
    if (!object) {
      return
    }

    const { focusNode, parentShape } = this.focusNode
    const property = this.property.shape
    const args = { focusNode, property, object }
    const dispatch = this.dispatch.form

    switch (edit.kind) {
      case 'set-value': {
        let newValue = edit.value
        if (typeof newValue === 'string') {
          const rdf = this.environment.value
          newValue = property.nodeKind?.equals(sh.IRI)
            ? rdf.namedNode(newValue)
            : rdf.literal(newValue, this.property.datatype)
        }
        dispatch.updateObject({ ...args, parentShape, newValue })
        this.dispatchEvent(new CustomEvent<HTMLElementEventMap['property-updated']['detail']>('property-updated', {
          detail: { focusNode, parentShape, property: property.id, object: object.key, newValue },
          bubbles: true,
          composed: true,
        }))
        break
      }
      case 'clear-value':
        dispatch.clearValue(args)
        break
      case 'remove':
        dispatch.removeObject(args)
        break
      case 'select-editor':
        dispatch.selectEditor({ ...args, editor: edit.editor })
        break
      case 'initialize-details':
        dispatch.createDetailsNodeState({ propertyShape: property.id, focusNode: edit.focusNode, shape: edit.shape })
        break
    }
  }

  private onSwitchToMultiEditor() {
    this.dispatch!.form.selectMultiEditor({
      focusNode: this.focusNode.focusNode,
      property: this.property.shape,
    })
  }

  private onSwitchToSingleEditors() {
    this.dispatch!.form.selectSingleEditors({
      focusNode: this.focusNode.focusNode,
      property: this.property.shape,
    })
  }

  private onAddObject() {
    this.dispatch!.form.addObject({
      focusNode: this.focusNode.focusNode,
      property: this.property.shape,
    })
  }

  render() {
    return html`
      <div class="label">
        <slot name="label">
          <label for="${this.property.shape.id.value}">
            ${localizedLabel(this.property.shape, { property: sh.name })}
          </label>
        </slot>
      </div>
      <div class="objects">
        ${this.renderObjects()}
        ${this.renderAddButton()}
      </div>
    `
  }

  renderObjects() {
    return html`${this.property.objects.map(this.renderObject.bind(this))}`
  }

  renderObject(object: PropertyObjectState) {
    return html`<sh1-object .objectKey="${object.key}"></sh1-object>`
  }

  renderAddButton() {
    if (this.property.canAdd) {
      return html`<sh1-button slot="add-object" kind="add-object">
        + ${localizedLabel(this.property.shape, { property: sh.name })}
      </sh1-button>`
    }

    return ''
  }
}
