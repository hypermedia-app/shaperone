import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import openWc from '@open-wc/eslint-config'
import tpluscode from '@tpluscode/eslint-config'
import { defineConfig, globalIgnores, includeIgnoreFile } from 'eslint/config'

const root = dirname(fileURLToPath(import.meta.url))
const devDependencies = ['**/test/**', '**/demo/**', 'packages/core-tests/**', 'eslint.config.js']

export default defineConfig([
  includeIgnoreFile(fileURLToPath(new URL('.gitignore', import.meta.url))),
  globalIgnores(['**/types/', '**/dist/', '**/*.snap.js', 'packages/rdx/', 'demos/lit-html/']),
  ...openWc,
  ...tpluscode,
  {
    settings: {
      'import-x/core-modules': ['@captaincodeman/rdx'],
    },
    rules: {
      'import-x/no-extraneous-dependencies': ['error', { devDependencies, optionalDependencies: false }],
      'arrow-parens': 'off', // The tpluscode preset enables @stylistic/arrow-parens.
      'no-shadow': 'off',
      'max-len': ['error', 200],
      'class-methods-use-this': 'off',
      'no-param-reassign': ['error', { props: false }],
      'lit/no-classfield-shadowing': 'warn',
      'wc-export/attach-shadow-constructor': 'error',
      'wc-export/guard-super-call': 'off',
      'wc-export/no-closed-shadow-root': 'error',
      'wc-export/no-constructor-attributes': 'error',
      'wc-export/no-constructor-params': 'error',
      'wc-export/no-invalid-element-name': 'error',
      'wc-export/no-self-class': 'error',
      'wc-export/no-typos': 'error',
      'wc-export/require-listener-teardown': 'error',
    },
  },
  {
    files: ['**/*.{ts,mts,cts,tsx}'],
    languageOptions: {
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: root,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    files: [
      'demos/examples/**/*',
      'demos/storybook/**/*',
      'packages/{core,hydra,shaperone,shoelace,vaadin}/**/*',
      'packages/testing/renderer.ts',
    ],
    ignores: [
      '**/*.{config,conf}.{js,mjs,cjs,ts,mts,cts}',
      'demos/storybook/.storybook/main.{js,mjs,cjs,ts,mts,cts}',
    ],
    rules: {
      'n/no-unsupported-features/node-builtins': 'off',
    },
  },
  {
    files: ['**/test/**/*.ts', 'packages/core-tests/**/*.ts'],
    rules: {
      'no-unused-expressions': 'warn',
      '@typescript-eslint/no-unused-expressions': 'off',
    },
  },
  {
    files: ['**/test/**/*.ts'],
    rules: {
      'lit-a11y/accessible-name': 'off',
      'prefer-arrow-callback': 'off',
    },
  },
  {
    files: ['packages/core/lib/components/*.ts'],
    rules: {
      '@typescript-eslint/no-empty-object-type': ['error', { allowInterfaces: 'always' }],
    },
  },
  {
    files: ['packages/vaadin/**/*'],
    rules: {
      'import-x/no-extraneous-dependencies': 'warn',
    },
  },
])
