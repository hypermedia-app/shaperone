import { expect } from '@open-wc/testing'
import type { ShaperoneEnvironment } from '@shaperone/core/env.js'
import defaultEnv from '@shaperone/core/env.js'
import { configure } from '../configure.js'

describe('configure', function () {
  it('registers the form and supplies the default environment to shared metadata factories', async function () {
    let metadataEnvironment: ShaperoneEnvironment | undefined

    await configure(({ editors }) => {
      editors.addMetadata((env) => {
        metadataEnvironment = env
        return env.dataset()
      })
    })

    expect(metadataEnvironment).to.equal(defaultEnv)
    expect(customElements.get('shaperone-form')).to.be.a('function')
  })
})
