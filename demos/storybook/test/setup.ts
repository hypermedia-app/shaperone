import { beforeEach, vi } from 'vitest'
import wikidataLabels from './fixtures/wikidata-labels.ttl?raw'

beforeEach(() => {
  const fetch = globalThis.fetch.bind(globalThis)
  const mock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, globalThis.location.href)
    if (url.origin === 'https://query.wikidata.org' && url.pathname === '/sparql') {
      return new Response(wikidataLabels, { headers: { 'Content-Type': 'text/turtle' } })
    }
    return fetch(input, init)
  })
  return () => mock.mockRestore()
})
