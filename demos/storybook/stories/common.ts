import type { Meta, StoryObj as Story } from '@storybook/web-components'
import { merge } from 'ts-deepmerge'
import type { ConfigCallback } from 'shaperone/configure.js'
import type { TurtleTemplateResult } from '@tpluscode/rdf-string'
import type { NamedNode } from '@rdfjs/types'
import groups from '../shapes/groups.ttl?raw'
import { render } from './render.js'

interface StoryFactory {
  (configure?: ConfigCallback, overrides?: Partial<Omit<Story, 'render' | 'loaders'>>): Story
}

export const defaultMeta: Meta = {
  component: 'shaperone-form',
  argTypes: {
    focusNode: {
      control: 'text',
    },
    shape: {
      control: 'text',
    },
    prefixes: {
      control: 'text',
    },
    debug: {
      control: 'boolean',
    },
  },
  args: {
    prefixes: 'schema',
  },
}

export const Grouping = createStoryObj({
  name: 'Grouping',
  args: {
    shapes: groups,
  },
})

interface CreateStory {
  name?: string
  shapes?: string
  data?: string | TurtleTemplateResult
  focusNode?: string | NamedNode
  prefixes?: string[]
  customPrefixes?: Record<string, string>
  debug?: boolean
}

export function createStory({ name, prefixes, customPrefixes, ...args }: CreateStory) {
  const defaults: Story = {
    name,
    args: {
      ...args,
      ...(prefixes && { prefixes: prefixes.join(',') }),
      ...(customPrefixes && { customPrefixes }),
    },
  }

  return createStoryObj(defaults)
}

function createStoryObj(defaults: Story): StoryFactory {
  return (configure, overrides = {}): Story => merge<Story[]>(defaults, overrides, {
    loaders: [
      async () => ({
        configure,
      }),
    ],
    render,
  })
}
