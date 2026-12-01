/**
 * @packageDocumentation
 * @module @shaperone/core/lib/property
 */

import type { DataFactory, Term } from '@rdfjs/types'
import { sh } from '@tpluscode/rdf-ns-builders'
import type { PropertyState } from '../models/forms/index.js'

export function createTerm(
  property: Pick<PropertyState, 'shape' | 'datatype'>,
  value: string,
  rdf: Pick<DataFactory, 'namedNode' | 'literal'>,
): Term {
  if (property.shape.nodeKind?.equals(sh.IRI)) {
    return rdf.namedNode(value)
  }

  return rdf.literal(value, property.datatype)
}
