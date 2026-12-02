import type { NamedNode } from '@rdfjs/types'
import type { StoryObj } from '@storybook/web-components'
import type { ShaperoneForm } from 'shaperone'
import { schema } from '@tpluscode/rdf-ns-builders'
import { expect, fireEvent, waitFor } from 'storybook/test'
import { getField } from '../../tests.js'
import { expectRdf } from '../../../test/rdf.js'

export async function getNativeControl<K extends keyof HTMLElementTagNameMap>(
  canvasElement: HTMLElement, tag: K, options?: Parameters<typeof getField>[1],
) {
  const field = await waitFor(getField(canvasElement, options))
  const control = await waitFor(() => {
    const control = field.editor.shadowRoot?.querySelector(tag)
    if (!control) {
      throw new Error(`The native ${tag} has not rendered`)
    }
    return control
  })
  return { ...field, control }
}

export async function getVaadinControl(canvasElement: HTMLElement, tag: string) {
  const { form, editor } = await waitFor(getField(canvasElement))
  return waitFor(() => {
    const control = editor.shadowRoot?.querySelector<HTMLElement & { value: string }>(tag)
    const label = control?.querySelector(':scope > [slot="label"]')
    if (!control?.shadowRoot || !label || typeof control.value !== 'string') {
      throw new Error(`The ${tag} control and its label have not rendered`)
    }
    return { form, control, label }
  })
}

export function expectLiteral(form: ShaperoneForm, predicate: NamedNode, text: string, languageOrDatatype?: string | NamedNode) {
  return waitFor(() => {
    const resource = form.resource!
    expectRdf(resource.out(predicate).term).to.equal(resource.literal(text, languageOrDatatype).term)
  })
}

export function expectNativeOptions(select: HTMLSelectElement, expected: [value: string, label: string][]) {
  return waitFor(async () => {
    await expect(select.options).toHaveLength(expected.length)
    for (const [index, [value, label]] of expected.entries()) {
      const option = select.options[index]
      await expect(option.value).toBe(value)
      if (label) {
        await expect(option).toHaveTextContent(label)
      }
      else {
        await expect(option).toBeEmptyDOMElement()
      }
    }
  })
}

export async function commitNativeText(control: HTMLInputElement | HTMLTextAreaElement, value: string) {
  control.value = value
  await fireEvent.blur(control)
}

export function testNativeText(tag: 'input' | 'textarea', value: string, initialValue = ''): NonNullable<StoryObj['play']> {
  const fieldName = tag === 'textarea' ? 'text area' : 'text field'
  return async ({ canvasElement, step }) => {
    const { form, control } = await getNativeControl(canvasElement, tag)

    await step(`Expect the ${fieldName} to start ${initialValue ? `with "${initialValue}"` : 'empty'}`, async () => {
      await expect(control).toHaveValue(initialValue)
    })

    if (initialValue) {
      await step(`Expect the initial schema:value to equal "${initialValue}"`, async () => {
        await expectLiteral(form, schema.value, initialValue)
      })
    }
    else {
      await step('Expect schema:value to have no values initially', async () => {
        await expect(form.resource?.out(schema.value).terms).toEqual([])
      })
    }

    await step(`Commit ${JSON.stringify(value)} in the ${fieldName}`, async () => {
      await commitNativeText(control, value)
    })
    await step(`Expect schema:value to equal ${JSON.stringify(value)}`, async () => {
      await expectLiteral(form, schema.value, value)
    })
  }
}

export function testLanguageBinding(languages: string[], initialText?: string): NonNullable<StoryObj['play']> {
  return async ({ canvasElement, step }) => {
    const { form, property } = await waitFor(getField(canvasElement))

    const expectedLanguages = languages.length ? `to allow only ${languages.join(', ')}` : 'to leave languages unrestricted'
    await step(`Expect the shape ${expectedLanguages}`, async () => {
      await expect(property.property.shape.languageIn).toEqual(languages)
    })

    if (initialText === undefined) {
      await step('Expect schema:value to have no values initially', async () => {
        await expect(form.resource?.out(schema.value).terms).toEqual([])
      })
    }
    else {
      await step(`Expect the existing schema:value to equal "${initialText}"@en`, async () => {
        await expectLiteral(form, schema.value, initialText, 'en')
      })
    }
  }
}
