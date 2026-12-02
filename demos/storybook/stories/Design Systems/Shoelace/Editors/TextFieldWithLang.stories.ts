import type { Meta } from '@storybook/web-components'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { configure } from '../configure.js'
import { commitText, expectLanguageValue, expectOptions, getLanguageField } from '../tests.js'
import textFieldWithLang from '../../../../shapes/editors/dash/TextFieldWithLang/basic.ttl?raw'
import limitedLangsShape from '../../../../shapes/editors/dash/TextFieldWithLang/limited-langs.ttl?raw'

const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

const languageOptions: [string, string][] = [['en', 'en'], ['es', 'es'], ['fr', 'fr']]

/**
 * Without `sh:languageIn`, the language tag can be entered directly.
 * The editor writes a literal once both a text value and a language tag are available.
 */
export const empty = createStory({
  name: 'Empty',
  shapes: textFieldWithLang,
})(configure)

empty.play = async ({ canvasElement, step }) => {
  const { form, field, language, fieldLabel, languageLabel } = await getLanguageField(canvasElement, 'dash-text-field', 'sl-input')

  await step('Expect the labeled single-line text field and free-form language input to start empty', async () => {
    await expect(fieldLabel).toHaveTextContent(/^text field with lang$/)
    await expect(languageLabel).toHaveTextContent(/^Language$/)
    await expect(field.type).toBe('text')
    await expect(field.value).toBe('')
    await expect(language.value).toBe('')
  })

  await step('Enter de before supplying text', async () => {
    await commitText(language, 'de')
  })
  await step('Expect schema:value to have no values until text is entered', async () => {
    await expect(form.resource?.out(schema.value).terms).toEqual([])
  })

  await step('Enter "Guten Tag" in the text field', async () => {
    await commitText(field, 'Guten Tag')
  })
  await step('Expect schema:value to equal "Guten Tag"@de', async () => {
    await expectLanguageValue(form, 'Guten Tag', 'de')
  })
}

/**
 * Existing language-tagged data populates both controls. Editing the text preserves the language tag.
 */
export const prefilled = createStory({
  name: 'Bound to existing data',
  shapes: textFieldWithLang,
  data: '<http://example.com/> <http://schema.org/value> "Hello world"@en .',
  focusNode: 'http://example.com/',
})(configure)

prefilled.play = async ({ canvasElement, step }) => {
  const { form, field, language, fieldLabel, languageLabel } = await getLanguageField(canvasElement, 'dash-text-field', 'sl-input')

  await step('Expect the labeled text field to show "Hello world" with language en', async () => {
    await expect(fieldLabel).toHaveTextContent(/^text field with lang$/)
    await expect(languageLabel).toHaveTextContent(/^Language$/)
    await waitFor(async () => {
      await expect(field.value).toBe('Hello world')
      await expect(language.value).toBe('en')
    })
  })
  await step('Expect the initial schema:value to equal "Hello world"@en', async () => {
    await expectLanguageValue(form, 'Hello world', 'en')
  })

  await step('Replace "Hello world" with "Hello again"', async () => {
    await commitText(field, 'Hello again')
  })
  await step('Expect "Hello again"@en to replace the original schema:value', async () => {
    await expectLanguageValue(form, 'Hello again', 'en')
  })
}

/**
 * `sh:languageIn` restricts the language dropdown to the tags listed by the shape.
 */
export const limitedLangs = createStory({
  name: 'With sh:languageIn',
  shapes: limitedLangsShape,
})(configure)

limitedLangs.play = async ({ canvasElement, step }) => {
  const { form, field, language, fieldLabel, languageLabel } = await getLanguageField(canvasElement, 'dash-text-field', 'sl-select')

  await step('Expect the labeled language dropdown to offer only en, es, and fr', async () => {
    await expect(fieldLabel).toHaveTextContent(/^text field with lang$/)
    await expect(languageLabel).toHaveTextContent(/^Language$/)
    await expect(field.value).toBe('')
    await expect(language.value).toBe('')
    await expectOptions(language, languageOptions)
  })

  await step('Enter "Hola mundo" without selecting a language', async () => {
    await commitText(field, 'Hola mundo')
  })
  await step('Expect schema:value to have no values until a language is selected', async () => {
    await expect(form.resource?.out(schema.value).terms).toEqual([])
  })

  await step('Select es from the language dropdown', async () => {
    await language.show()
    await userEvent.click(within(language).getByText('es'))
    await expect(language.value).toBe('es')
  })
  await step('Expect schema:value to equal "Hola mundo"@es', async () => {
    await expectLanguageValue(form, 'Hola mundo', 'es')
  })
}

/**
 * The dropdown reflects the tag of an existing literal. Selecting another language changes the tag while preserving the text.
 */
export const limitedLangsPrefilled = createStory({
  name: 'Bound to existing data (with sh:languageIn)',
  shapes: limitedLangsShape,
  data: '<http://example.com/> <http://schema.org/value> "Hello world"@en .',
  focusNode: 'http://example.com/',
})(configure)

limitedLangsPrefilled.play = async ({ canvasElement, step }) => {
  const { form, field, language, fieldLabel, languageLabel } = await getLanguageField(canvasElement, 'dash-text-field', 'sl-select')

  await step('Expect the labeled language dropdown to show en for "Hello world"', async () => {
    await expect(fieldLabel).toHaveTextContent(/^text field with lang$/)
    await expect(languageLabel).toHaveTextContent(/^Language$/)
    await expectOptions(language, languageOptions)
    await waitFor(async () => {
      await expect(field.value).toBe('Hello world')
      await expect(language.value).toBe('en')
    })
  })
  await step('Expect the initial schema:value to equal "Hello world"@en', async () => {
    await expectLanguageValue(form, 'Hello world', 'en')
  })

  await step('Select fr and expect the text field to retain "Hello world"', async () => {
    await language.show()
    await userEvent.click(within(language).getByText('fr'))
    await expect(language.value).toBe('fr')
    await expect(field.value).toBe('Hello world')
  })
  await step('Expect "Hello world"@fr to replace the English schema:value', async () => {
    await expectLanguageValue(form, 'Hello world', 'fr')
  })
}
