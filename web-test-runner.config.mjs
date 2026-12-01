import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { esbuildPlugin } from '@web/dev-server-esbuild'
import { fromRollup } from '@web/dev-server-rollup'
import commonjs from '@rollup/plugin-commonjs'
import { puppeteerLauncher } from '@web/test-runner-puppeteer'
import { polyfill } from '@web/dev-server-polyfill'
import { build } from 'esbuild'

const immer = {
  resolveImport({ source }) {
    if (/immer/.test(source)) {
      return '/node_modules/immer/dist/immer.umd.development.js'
    }

    return undefined
  },
  transform(context) {
    return context.body.replace('{ produce }', 'produce')
  },
}

const rdx = {
  resolveImport({ source }) {
    if (/@captaincodeman\/rdx/.test(source)) {
      return '/packages/rdx/src/index.ts'
    }
  },
}

const requireFromShaperone = createRequire(new URL('./packages/shaperone/package.json', import.meta.url))
const rdfLiteralUrl = '/web_modules/rdf-literal.js'
let rdfLiteralBundle

const rdfLiteral = {
  name: 'rdf-literal-browser-bundle',
  resolveImport({ source }) {
    if (source === 'rdf-literal') return rdfLiteralUrl
  },
  async serve({ path }) {
    if (path !== rdfLiteralUrl) return

    // Expose fromRdf as a native ESM export and convert the internal CommonJS modules together.
    rdfLiteralBundle ??= build({
      stdin: {
        contents: `const rdfLiteral = require('rdf-literal')
export const { fromRdf } = rdfLiteral
export default rdfLiteral`,
        resolveDir: dirname(requireFromShaperone.resolve('lit-rdf/sort.js')),
      },
      bundle: true,
      format: 'esm',
      platform: 'browser',
      write: false,
    })

    const { outputFiles: [file] } = await rdfLiteralBundle
    return { body: file.text, type: 'js' }
  },
}

const config = {
  groups: [
    { name: 'hydra', files: 'packages/hydra/test/**/*.test.ts' },
    { name: 'shaperone', files: 'packages/shaperone/test/**/*.test.ts' },
    { name: 'vaadin', files: 'packages/vaadin/test/**/*.test.ts' },
    { name: 'shoelace', files: 'packages/shoelace/test/**/*.test.ts' },
  ],
  coverage: true,
  nodeResolve: {
    browser: true,
    modulePaths: ['packages'],
  },
  concurrency: 1,
  plugins: [
    esbuildPlugin({ ts: true, js: true, target: 'auto', tsconfig: 'tsconfig.json' }),
    immer,
    rdx,
    rdfLiteral,
    fromRollup(commonjs)({
      exclude: [
        '**/node_modules/@open-wc/**/*',
        '**/node_modules/chai/**/*',
        '**/node_modules/chai-dom/**/*',
        '**/node_modules/sinon-chai/**/*',
      ],
    }),
    polyfill({
      scopedCustomElementRegistry: true,
    }),
  ],
}

if (process.env.CI) {
  config.browsers = [
    puppeteerLauncher({
      launchOptions: {
        args: ['--no-sandbox'],
      },
    }),
  ]
  delete config.concurrency
}

export default config
