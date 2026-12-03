import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import type { StorybookConfig } from '@storybook/web-components-vite'
import remarkGfm from 'remark-gfm'

const require = createRequire(import.meta.url)
const packagePath = (name: string) => dirname(require.resolve(`${name}/package.json`))

const config: StorybookConfig = {
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.@(js|jsx|mjs|ts|tsx)'],

  addons: [
    packagePath('@storybook/addon-links'),
    packagePath('@storybook/addon-vitest'),
    {
      name: packagePath('@storybook/addon-docs'),
      options: {
        mdxPluginOptions: {
          mdxCompileOptions: {
            remarkPlugins: [remarkGfm],
          },
        },
      },
    },
  ],

  framework: packagePath('@storybook/web-components-vite'),

  staticDirs: [
    '../shapes',
    '../../../node_modules/@shoelace-style/',
    '../_media',
  ],
}
export default config
