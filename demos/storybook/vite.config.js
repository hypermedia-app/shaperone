import { createRequire } from 'node:module'
import { NodeGlobalsPolyfillPlugin } from '@esbuild-plugins/node-globals-polyfill'
import rollupNodePolyFill from 'rollup-plugin-polyfill-node'
import react from '@vitejs/plugin-react'

const requireFromConfig = createRequire(import.meta.url)

export default {
  define: {
    global: 'window',
  },
  resolve: {
    alias: [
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
  build: {
    rollupOptions: {
      plugins: [rollupNodePolyFill()],
    },
  },
  plugins: [
    react({
      jsxRuntime: 'automatic',
    }),
  ],
}
