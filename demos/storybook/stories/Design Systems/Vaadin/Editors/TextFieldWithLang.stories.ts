import type { Meta } from '@storybook/web-components'
import { createStory, defaultMeta } from '../../../common.js'
import { configure } from '../configure.js'
import { testLanguageBinding } from '../tests.js'
import textFieldWithLang from '../../../../shapes/editors/dash/TextFieldWithLang/basic.ttl?raw'
import limitedLangsShape from '../../../../shapes/editors/dash/TextFieldWithLang/limited-langs.ttl?raw'

const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

// The language-aware Vaadin editor is not registered. These stories exercise the shape and data binding.
export const empty = createStory({
  name: 'Empty',
  shapes: textFieldWithLang,
})(configure)

empty.play = testLanguageBinding([])

export const prefilled = createStory({
  name: 'Bound to existing data',
  shapes: textFieldWithLang,
  data: '<http://example.com/> <http://schema.org/value> "Hello world"@en .',
  focusNode: 'http://example.com/',
})(configure)

prefilled.play = testLanguageBinding([], 'Hello world')

export const limitedLangs = createStory({
  name: 'With sh:languageIn',
  shapes: limitedLangsShape,
})(configure)

limitedLangs.play = testLanguageBinding(['en', 'es', 'fr'])

export const limitedLangsPrefilled = createStory({
  name: 'Bound to existing data (with sh:languageIn)',
  shapes: limitedLangsShape,
  data: '<http://example.com/> <http://schema.org/value> "Hello world"@en .',
  focusNode: 'http://example.com/',
})(configure)

limitedLangsPrefilled.play = testLanguageBinding(['en', 'es', 'fr'], 'Hello world')
