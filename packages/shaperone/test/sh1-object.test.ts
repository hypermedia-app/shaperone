import { ContextProvider } from '@lit/context'
import { chai, defineCE, elementUpdated, expect, fixture } from '@open-wc/testing'
import { html as litHtml } from 'lit'
import { html, unsafeStatic } from 'lit/static-html.js'
import $rdf from '@shaperone/testing/env.js'
import { testFocusNode, testObjectState, testPropertyState } from '@shaperone/testing/models/form.js'
import { sinon } from '@shaperone/testing'
import { dash, sh } from '@tpluscode/rdf-ns-builders'
import rdfMatchers from 'mocha-chai-rdf/matchers.js'
import 'lit-rdf/components/rdf-environment.js'
import { ObjectEditEvent } from '../components/events.js'
import { objectRenderingContext, propertyContext, type PropertyContext } from '../components/propertyContext.js'
import { Sh1Object } from '../components/sh1-object.js'
import { Sh1Property } from '../components/sh1-property.js'
import DetailsEditor from '../editors/Details.js'
import { SingleEditorBase } from '../editors/SingleEditorBase.js'
import { store } from '../store.js'

chai.use(rdfMatchers)

const objectTag = unsafeStatic(defineCE(class extends Sh1Object {
  static scopedElements = {
    'dash-text-field': class extends SingleEditorBase {},
    'dash-details': DetailsEditor,
  }
}))
const value = { ...testObjectState(), selectedEditor: dash.TextFieldEditor }
const textAreaEditor = dash.TextAreaEditor
const property = { ...testPropertyState(), objects: [value] }
const focusNodeState = testFocusNode()
const context: PropertyContext = {
  focusNode: focusNodeState,
  property,
}

describe('sh1-object', function () {
  let host: HTMLElement
  let provider: ContextProvider<typeof propertyContext>

  beforeEach(async function () {
    host = await fixture<HTMLElement>(html`<rdf-environment></rdf-environment>`)
    provider = new ContextProvider(host, { context: propertyContext, initialValue: context })
  })

  it('updates its editor and remove button when the property snapshot changes', async function () {
    const object = await fixture<Sh1Object>(html`<${objectTag} .objectKey=${value.key}></${objectTag}>`, { parentNode: host })
    const root = object.shadowRoot!

    const editor = root.querySelector<SingleEditorBase>('dash-text-field')!
    await elementUpdated(editor)
    expect(editor.property.shape).to.equal(context.property.shape)
    expect(editor.focusNode).to.equal(context.focusNode)
    expect(editor.value).to.equal(value)
    expect(root.querySelector('sh1-button')?.hasAttribute('hidden')).to.equal(false)

    const updatedValue = { ...value, object: $rdf.clownface().literal('Jane') }
    provider.setValue({ ...context, property: { ...context.property, objects: [updatedValue] } })
    await elementUpdated(object)
    await elementUpdated(editor)
    expect(editor.value).to.equal(updatedValue)

    provider.setValue({
      ...context,
      property: {
        ...context.property,
        canRemove: false,
        objects: [{ ...value, selectedEditor: textAreaEditor }],
      },
    })
    await elementUpdated(object)

    expect(root.querySelector('dash-text-field')).to.equal(null)
    expect(root.querySelector('dash-text-area')).not.to.equal(null)
    expect(root.querySelector('sh1-button')?.hasAttribute('hidden')).to.equal(true)
  })

  const edits = [
    { event: 'value-changed', input: { value: 'Jane' }, expected: { kind: 'set-value', value: 'Jane' } },
    { event: 'cleared', input: undefined, expected: { kind: 'clear-value' } },
    { event: 'remove-object', input: undefined, expected: { kind: 'remove' } },
    { event: 'editor-selected', input: { editor: textAreaEditor }, expected: { kind: 'select-editor', editor: textAreaEditor } },
  ]

  for (const { event, input, expected } of edits) {
    it(`forwards ${event} as a typed intent for its value key`, async function () {
      const object = await fixture<Sh1Object>(html`<${objectTag} .objectKey=${value.key}></${objectTag}>`, { parentNode: host })
      const intents: ObjectEditEvent[] = []
      const originalEvents: Event[] = []
      const editor = object.shadowRoot!.querySelector('dash-text-field')!
      host.addEventListener('object-edit-requested', intent => intents.push(intent))
      host.addEventListener(event, original => originalEvents.push(original))

      editor.dispatchEvent(new CustomEvent(event, { detail: input, bubbles: true, composed: true }))

      expect(intents).to.have.lengthOf(1)
      expect(intents[0]).to.be.instanceOf(ObjectEditEvent)
      expect(intents[0].detail).to.deep.equal({ ...expected, key: value.key })
      expect(originalEvents).to.have.lengthOf(0)
    })
  }

  it('forwards a details initialization request for its value key', async function () {
    const object = await fixture<Sh1Object>(html`<${objectTag} .objectKey=${value.key}></${objectTag}>`, { parentNode: host })
    const focusNode = $rdf.clownface().blankNode()
    const shape = $rdf.rdfine.sh.NodeShape($rdf.clownface().blankNode())
    const intents: ObjectEditEvent[] = []
    host.addEventListener('object-edit-requested', intent => intents.push(intent))

    object.dispatchEvent(new CustomEvent('init-object-state', {
      detail: { propertyShape: context.property.shape.id, focusNode, shape },
      bubbles: true,
      composed: true,
    }))

    expect(intents).to.have.lengthOf(1)
    expect(intents[0].detail).to.deep.equal({ kind: 'initialize-details', key: value.key, focusNode, shape })
  })

  it('updates the details editor when its nested focus node becomes available', async function () {
    const detailsProperty = testPropertyState()
    const nodeShape = $rdf.rdfine.sh.NodeShape(detailsProperty.shape.pointer.blankNode())
    detailsProperty.shape.pointer.addOut(sh.node, nodeShape.id)
    const focusNode = $rdf.clownface().blankNode()
    const detailsValue = { ...value, object: focusNode, selectedEditor: dash.DetailsEditor }
    provider.setValue({
      focusNode: focusNodeState,
      property: { ...detailsProperty, objects: [detailsValue] },
    })
    const rendering = new ContextProvider(host, {
      context: objectRenderingContext,
      initialValue: { editorComponents: {}, detailNodes: {} },
    })
    const intents: ObjectEditEvent[] = []
    host.addEventListener('object-edit-requested', intent => intents.push(intent))

    const object = await fixture<Sh1Object>(html`<${objectTag} .objectKey=${value.key}></${objectTag}>`, { parentNode: host })
    const details = object.shadowRoot!.querySelector<DetailsEditor>('dash-details')!
    await elementUpdated(details)
    expect(details.nodeShape?.equals(nodeShape)).to.equal(true)
    expect(details.objectNode).to.equal(undefined)
    expect(intents.map(event => event.detail.kind)).to.deep.equal(['initialize-details'])

    const objectNode = testFocusNode(focusNode)
    rendering.setValue({
      editorComponents: {},
      detailNodes: { [`${detailsProperty.shape.id.value}/${focusNode.value}`]: objectNode },
    })
    await elementUpdated(object)
    await elementUpdated(details)

    expect(details.objectNode).to.equal(objectNode)
    expect(intents).to.have.lengthOf(1)
  })

  it('lets only the nearest property pass the edit to the store', async function () {
    const dispatch = store().dispatch
    const updateObject = sinon.stub(dispatch.form, 'updateObject')
    const propertyTag = unsafeStatic(defineCE(class extends Sh1Property {
      protected get dispatch() {
        return dispatch
      }

      render() {
        return litHtml`<slot></slot>`
      }
    }))
    const outer = await fixture<Sh1Property>(html`
      <${propertyTag} .focusNode=${focusNodeState} .property=${property}>
        <${propertyTag} .focusNode=${focusNodeState} .property=${property}>
          <${objectTag} id="edited-object" .objectKey=${value.key}></${objectTag}>
        </${propertyTag}>
      </${propertyTag}>
    `, { parentNode: host })
    const outerIntents: ObjectEditEvent[] = []
    outer.addEventListener('object-edit-requested', event => outerIntents.push(event))
    const object = outer.querySelector<Sh1Object>('#edited-object')!
    await elementUpdated(object)

    object.dispatchEvent(new CustomEvent('value-changed', {
      detail: { value: 'Jane' },
      bubbles: true,
      composed: true,
    }))

    expect(updateObject.callCount).to.equal(1)
    expect(updateObject.firstCall.args[0].object).to.equal(value)
    const { newValue } = updateObject.firstCall.args[0]
    expect(newValue).to.eq($rdf.literal('Jane'))
    expect(outerIntents).to.have.lengthOf(0)
  })
})
