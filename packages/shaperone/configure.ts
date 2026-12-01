/**
 * Exports configuration objects used to set up shaperone
 *
 * @packageDocumentation
 * @module shaperone/configure
 */

import '@webcomponents/scoped-custom-element-registry'
import CoreMetadata from '@shaperone/core/metadata.js'
import store from './store.js'
import * as native from './NativeComponents.js'

const { components, renderer, editors, validation } = store.dispatch

export interface ConfigCallback {
  (arg: {
    components: typeof components
    renderer: typeof renderer
    editors: typeof editors
    validation: typeof validation
  }): void | Promise<void>
}

export async function configure(userConfigure?: ConfigCallback): Promise<void> {
  editors.addMetadata(CoreMetadata)
  components.pushComponents(native.editors)
  renderer.pushComponents(native.layoutComponents)
  await editors.loadDash()

  await userConfigure?.({ components, renderer, editors, validation })

  await import('./lib/shaperone-form.js')
}
