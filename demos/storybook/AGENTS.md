# Storybook interaction tests

- Wrap RDF graph assertions in named Storybook `step()` calls. Include the predicate and full expected IRI in the step label so the Interactions debugger shows what is being asserted. For an empty result, name the predicate and state that it has no values.
- Assert against the form's RDF graph inside the step. Use `expectRdf` from `test/rdf.ts` for RDF term equality and put any `waitFor()` retries inside the named step.
