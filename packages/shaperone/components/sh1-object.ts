import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { ContextConsumer, ContextProvider } from '@lit/context'
import { ScopedElementsMixin } from '@open-wc/scoped-elements/lit-element.js'
import { property } from 'lit/decorators.js'
import { dash, sh } from '@tpluscode/rdf-ns-builders'
import { isResource } from 'is-graph-pointer'
import type { ShaperoneEnvironment } from '@shaperone/core/env.js'
import { Environment } from 'lit-rdf/controllers.js'
import { spread } from '@open-wc/lit-helpers'
import type { NamedNode } from '@rdfjs/types'
import * as staticLit from 'lit/static-html.js'
import type { NodeShape } from '@rdfine/shacl'
import type { FocusNodeState } from '@shaperone/core/models/forms/index.js'
import { getEditorTagName } from './editor.js'
import { ObjectEditEvent, type ObjectEdit } from './events.js'
import { objectRenderingContext, propertyContext } from './propertyContext.js'
import { editorContext } from './editorContext.js'

export class Sh1Object extends ScopedElementsMixin(LitElement) {
  private readonly environment = new Environment<ShaperoneEnvironment>(this)
  private readonly context = new ContextConsumer(this, { context: propertyContext, subscribe: true })
  private readonly rendering = new ContextConsumer(this, { context: objectRenderingContext, subscribe: true })
  private readonly editor = new ContextProvider(this, { context: editorContext })

  static get styles() {
    return css`
      :host {
        display: block;
      }
    `
  }

  @property({ attribute: false })
  objectKey?: string

  constructor() {
    super()

    this.addEventListener('value-changed', event => this.emitEdit(event, { kind: 'set-value', value: event.detail.value }))
    this.addEventListener('cleared', event => this.emitEdit(event, { kind: 'clear-value' }))
    this.addEventListener('remove-object', event => this.emitEdit(event, { kind: 'remove' }))
    this.addEventListener('editor-selected', event => this.emitEdit(event, { kind: 'select-editor', editor: event.detail.editor }))
    this.addEventListener('init-object-state', (event) => {
      event.stopPropagation()
      this.initDetailsEditor(event.detail)
    })
  }

  private emitEdit(event: Event, edit: ObjectEdit) {
    event.stopPropagation()
    this.requestEdit(edit)
  }

  private requestEdit(edit: ObjectEdit) {
    if (this.objectKey !== undefined) {
      this.dispatchEvent(new ObjectEditEvent(this.objectKey, edit))
    }
  }

  initDetailsEditor({ focusNode, shape }: HTMLElementEventMap['init-object-state']['detail']) {
    this.requestEdit({ kind: 'initialize-details', focusNode, shape })
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties)
    const context = this.context.value
    const value = context?.property.objects.find(object => object.key === this.objectKey)
    if (!context || !value) {
      this.editor.setValue(undefined)
      return
    }

    let nodeShape: NodeShape | undefined
    let objectNode: Readonly<FocusNodeState> | undefined
    if (value.selectedEditor?.equals(dash.DetailsEditor)) {
      const { shape } = context.property
      const overrideShape = value.overrides?.out(sh.node)
      nodeShape = isResource(overrideShape)
        ? this.environment.value.rdfine.sh.NodeShape(overrideShape)
        : shape.node

      if (value.object) {
        objectNode = this.rendering.value?.detailNodes[`${shape.id.value}/${value.object.value}`]
      }
    }

    const previous = this.editor.value
    if (previous?.property !== context.property || previous.focusNode !== context.focusNode
      || previous.value !== value || previous.nodeShape !== nodeShape || previous.objectNode !== objectNode) {
      this.editor.setValue({ ...context, value, nodeShape, objectNode })
    }
  }

  render() {
    const context = this.editor.value
    if (!context) {
      return ''
    }

    return html`
      ${this.renderEditor()}
      <sh1-button kind="remove-object"
                  ?hidden="${!context.property.canRemove}"
                  click="remove-object">×</sh1-button>
    `
  }

  renderEditor() {
    const editor = this.editor.value?.value.selectedEditor
    if (!editor) {
      return ''
    }

    if (editor.equals(dash.DetailsEditor)) {
      return html`<dash-details class="editor"></dash-details>`
    }

    return this.renderComponent(editor, { class: 'editor' })
  }

  renderComponent(editor: NamedNode, data: Record<string, unknown>): TemplateResult {
    let extended: TemplateResult | symbol = nothing

    const component = this.rendering.value?.editorComponents[editor.value]
    if (component?.extends) {
      extended = this.renderComponent(component.extends, {
        ...data,
        class: undefined,
      })
    }

    const tagName = staticLit.literal`${staticLit.unsafeStatic(getEditorTagName(editor))}`
    return staticLit.html`<${tagName} ${spread(data)}>${extended}</${tagName}>`
  }
}
