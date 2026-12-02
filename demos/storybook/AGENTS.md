# Storybook interaction tests

- Use named `step()` calls for UI assertions when the debugger would otherwise show a bare value such as `expect(true).toBe(true)`. Name the control and expected state, and group assertions about the same state in one step.
- Wrap RDF graph assertions in named Storybook `step()` calls. Include the predicate and full expected IRI in the step label so the Interactions debugger shows what is being asserted. For an empty result, name the predicate and state that it has no values.
- Assert against the form's RDF graph inside the step. Pass RDF/JS terms to `expectRdf` from `test/rdf.ts`. For a Clownface pointer, pass its `.term` so the assertion checks a single value. Put any `waitFor()` retries inside the named step.
