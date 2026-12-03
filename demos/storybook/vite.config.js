import { createRequire } from 'node:module'
import { NodeGlobalsPolyfillPlugin } from '@esbuild-plugins/node-globals-polyfill'
import rollupNodePolyFill from 'rollup-plugin-polyfill-node'
import react from '@vitejs/plugin-react'

const requireFromConfig = createRequire(import.meta.url)
const nodePolyfills = rollupNodePolyFill()

export default {
  define: {
    global: 'window',
  },
  resolve: {
    alias: [
      {
        find: /^node:(buffer|events|process)$/,
        replacement: '$1',
        customResolver: nodePolyfills.resolveId,
      },
      { find: 'stream', replacement: 'readable-stream' },
      { find: 'node:stream', replacement: 'readable-stream' },
      { find: 'zlib', replacement: 'browserify-zlib' },
      { find: /^(node:)?util$/, replacement: requireFromConfig.resolve('util/') },
    ],
  },
  optimizeDeps: {
    esbuildOptions: {
      plugins: [
        NodeGlobalsPolyfillPlugin({
          process: true,
          buffer: true,
        }),
      ],
    },
  },
  plugins: [
    nodePolyfills,
    react({
      jsxRuntime: 'automatic',
    }),
  ],
}
