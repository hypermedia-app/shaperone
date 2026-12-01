import '@coreui/coreui/dist/css/coreui.min.css'

import process from 'node:process'
import { Buffer } from 'node:buffer'
import EventEmitter from 'node:events'
import { SyntaxHighlighter } from 'storybook/internal/components'
import turtle from 'react-syntax-highlighter/dist/esm/languages/prism/turtle'
import React from 'react'
import stringToStream from 'string-to-stream'
import { Description, Stories, Subtitle, Title } from '@storybook/addon-docs/blocks'
import { setBasePath } from '@shoelace-style/shoelace/dist/utilities/base-path.js'
import * as Shaperone from 'shaperone'
import onetime from 'onetime'
import $rdf from '../lib/env.js'

const configure = onetime(() => Shaperone.configure())

SyntaxHighlighter.registerLanguage('turtle', turtle)

setBasePath(new URL('./shoelace/dist', window.location.href).pathname)

Object.assign(window, { Buffer, process, EventEmitter })

const preview = {
  tags: ['autodocs', '!test'],
  parameters: {
    options: {
      storySort: {
        method: 'alphabetical',
        order: [
          'Getting Started',
          'Shaperone anatomy',
          'Basic Usage',
          'Editors',
          ['Introduction', '*', 'DASH', ['DASH Forms']],
          'Design Systems',
        ],
      },
    },
    controls: {
      disableSaveFromUI: true,
    },
    docs: {
      codePanel: true,
      toc: {
        headingSelector: 'h1, h2, h3',
      },
      page: () => (
        <>
          <Title />
          <Subtitle />
          <Description />
          <Stories />
        </>
      ),
    },

  },
  loaders: [async ({ args }: Record<any, any>) => {
    let shapes = $rdf.clownface()
    if (args.shapes) {
      shapes = $rdf.clownface({
        dataset: await $rdf.dataset()
          .import($rdf.formats.parsers.import('text/turtle', stringToStream(args.shapes))!),
      })

      if (args.shape) {
        shapes = shapes.namedNode(args.shape)
      }
    }

    let data = $rdf.clownface()
    if (args.data) {
      data = $rdf.clownface({
        dataset: await $rdf.dataset()
          .import($rdf.formats.parsers.import('text/turtle', stringToStream(args.data.toString()))!),
      })
    }

    await configure()
    return { shapes, data }
  }],
}

export default preview
