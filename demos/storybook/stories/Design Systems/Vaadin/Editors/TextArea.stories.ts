import type { Meta } from '@storybook/web-components'
import { createStory, defaultMeta } from '../../../common.js'
import { configure } from '../configure.js'
import { testNativeText } from '../tests.js'
import textArea from '../../../../shapes/editors/dash/TextArea/basic.ttl?raw'

const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

export const empty = createStory({
  name: 'Empty',
  shapes: textArea,
})(configure)

empty.play = testNativeText('textarea', 'First line\nSecond line')

export const prefilled = createStory({
  name: 'Bound to existing data',
  shapes: textArea,
  data: '<http://example.com/> <http://schema.org/value> "Hello world" .',
  focusNode: 'http://example.com/',
})(configure)

prefilled.play = testNativeText('textarea', 'Hello again\nGoodbye for now', 'Hello world')
