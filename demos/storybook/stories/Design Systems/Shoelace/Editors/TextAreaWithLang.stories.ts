import type { Meta } from '@storybook/web-components'
import type { SlInput, SlSelect, SlTextarea } from '@shoelace-style/shoelace'
import type { ShaperoneForm } from 'shaperone'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'
import { createStory, defaultMeta } from '../../../common.js'
import { getField } from '../../../tests.js'
import { configure } from '../configure.js'
import { expectOptions } from '../tests.js'
import textAreaWithLang from '../../../../shapes/editors/dash/TextAreaWithLang/basic.ttl?raw'
import limitedLangsShape from '../../../../shapes/editors/dash/TextAreaWithLang/limited-langs.ttl?raw'
import { expectRdf } from '../../../../test/rdf.js'

const meta: Meta = {
  ...defaultMeta,
  tags: ['test'],
}

export default meta

interface LanguageControls {
  'sl-input': SlInput
  'sl-select': SlSelect
}

const languageOptions: [string, string][] = [['en', 'en'], ['es', 'es'], ['fr', 'fr']]

async function getControls<K extends keyof LanguageControls>(canvasElement: HTMLElement, languageTag: K) {
  const { form, property, editor } = await waitFor(getField(canvasElement))
  const { textarea, language } = await waitFor(() => {
    const textarea = editor.querySelector('dash-text-area')?.shadowRoot?.querySelector<SlTextarea>('sl-textarea')
    const language = editor.shadowRoot?.querySelector<LanguageControls[K]>(languageTag)
    if (typeof textarea?.value !== 'string' || typeof language?.value !== 'string') {
      throw new Error('The Shoelace text area and language control are not ready')
    }
    return { textarea, language }
  })
  await language.updateComplete
  return {
    form,
    textarea,
    language,
    fieldLabel: property.shadowRoot?.querySelector('#label'),
    languageLabel: language.shadowRoot?.querySelector('[part="form-control-label"]'),
  }
}

async function commitText(input: SlInput | SlTextarea, value: string) {
  input.value = value
  await fireEvent(input, new CustomEvent('sl-change'))
}

function expectValue(form: ShaperoneForm, value: string, language: string) {
  return waitFor(() => {
    const resource = form.resource!
    expectRdf(resource.out(schema.value).term).to.equal(resource.literal(value, language).term)
  })
}

/**
 * Without a `sh:languageIn` constraint, the language tag can be entered directly.
 * The editor writes a literal once both the text and language have been supplied.
 */
export const empty = createStory({
  name: 'Empty',
  shapes: textAreaWithLang,
})(configure)

empty.play = async ({ canvasElement, step }) => {
  const { form, textarea, language, fieldLabel, languageLabel } = await getControls(canvasElement, 'sl-input')

  await step('Expect the labeled text area and free-form language input to start empty', async () => {
    await expect(fieldLabel).toHaveTextContent(/^text area with lang$/)
    await expect(languageLabel).toHaveTextContent(/^Language$/)
    await expect(textarea.value).toBe('')
    await expect(language.value).toBe('')
  })

  const value = 'Erste Zeile\nZweite Zeile'
  await step('Enter two lines without choosing a language', async () => {
    await commitText(textarea, value)
  })
  await step('Expect schema:value to have no values until a language is entered', async () => {
    await expect(form.resource?.out(schema.value).terms).toEqual([])
  })

  await step('Enter de in the free-form language input', async () => {
    await commitText(language, 'de')
  })
  await step('Expect schema:value to contain the two lines as a German literal (@de)', async () => {
    await expectValue(form, value, 'de')
  })
}

/**
 * An existing language-tagged literal populates both controls. Editing its text preserves the language tag.
 */
export const prefilled = createStory({
  name: 'Bound to existing data',
  shapes: textAreaWithLang,
  data: '<http://example.com/> <http://schema.org/value> "Hello world"@en .',
  focusNode: 'http://example.com/',
})(configure)

prefilled.play = async ({ canvasElement, step }) => {
  const { form, textarea, language, fieldLabel, languageLabel } = await getControls(canvasElement, 'sl-input')

  await step('Expect the labeled text area to show "Hello world" with language en', async () => {
    await expect(fieldLabel).toHaveTextContent(/^text area with lang$/)
    await expect(languageLabel).toHaveTextContent(/^Language$/)
    await waitFor(async () => {
      await expect(textarea.value).toBe('Hello world')
      await expect(language.value).toBe('en')
    })
  })

  await step('Expect the initial schema:value to equal "Hello world"@en', async () => {
    await expectValue(form, 'Hello world', 'en')
  })

  const value = 'Hello again\nGoodbye for now'
  await step('Replace "Hello world" with two lines', async () => {
    await commitText(textarea, value)
  })
  await step('Expect the multiline literal to replace schema:value and retain @en', async () => {
    await expectValue(form, value, 'en')
  })
}

/**
 * `sh:languageIn` limits the dropdown to the language tags listed in the shape.
 */
export const limitedLangs = createStory({
  name: 'With sh:languageIn',
  shapes: limitedLangsShape,
})(configure)

limitedLangs.play = async ({ canvasElement, step }) => {
  const { form, textarea, language, fieldLabel, languageLabel } = await getControls(canvasElement, 'sl-select')

  await step('Expect the labeled language dropdown to offer only en, es, and fr', async () => {
    await expect(fieldLabel).toHaveTextContent(/^text field with lang$/)
    await expect(languageLabel).toHaveTextContent(/^Language$/)
    await expect(textarea.value).toBe('')
    await expect(language.value).toBe('')
    await expectOptions(language, languageOptions)
  })

  await step('Select es before entering text', async () => {
    await language.show()
    await userEvent.click(within(language).getByText('es'))
    await expect(language.value).toBe('es')
  })
  await step('Expect schema:value to have no values until text is entered', async () => {
    await expect(form.resource?.out(schema.value).terms).toEqual([])
  })

  const value = 'Primera línea\nSegunda línea'
  await step('Enter and commit two lines in the text area', async () => {
    await commitText(textarea, value)
  })
  await step('Expect schema:value to contain the two lines as a Spanish literal (@es)', async () => {
    await expectValue(form, value, 'es')
  })
}

/**
 * The dropdown reflects the language tag of existing data. Choosing a different language updates the tag on the same text.
 */
export const limitedLangsPrefilled = createStory({
  name: 'Bound to existing data (with sh:languageIn)',
  shapes: limitedLangsShape,
  data: '<http://example.com/> <http://schema.org/value> "Hello world"@en .',
  focusNode: 'http://example.com/',
})(configure)

limitedLangsPrefilled.play = async ({ canvasElement, step }) => {
  const { form, textarea, language, fieldLabel, languageLabel } = await getControls(canvasElement, 'sl-select')

  await step('Expect the labeled language dropdown to show en for "Hello world"', async () => {
    await expect(fieldLabel).toHaveTextContent(/^text field with lang$/)
    await expect(languageLabel).toHaveTextContent(/^Language$/)
    await expectOptions(language, languageOptions)
    await waitFor(async () => {
      await expect(textarea.value).toBe('Hello world')
      await expect(language.value).toBe('en')
    })
  })

  await step('Expect the initial schema:value to equal "Hello world"@en', async () => {
    await expectValue(form, 'Hello world', 'en')
  })

  await step('Select fr and expect the text area to retain "Hello world"', async () => {
    await language.show()
    await userEvent.click(within(language).getByText('fr'))
    await expect(language.value).toBe('fr')
    await expect(textarea.value).toBe('Hello world')
  })
  await step('Expect "Hello world"@fr to replace the English schema:value', async () => {
    await expectValue(form, 'Hello world', 'fr')
  })
}
