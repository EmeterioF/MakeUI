# tests/

Two kinds of checks live here.

## 1. Behaviour tests (`tests/unit`)

Real unit tests over the editor domain logic, run with [Vitest](https://vitest.dev).

```bash
npm test              # run once
npm run test:watch    # watch mode
npm run test:unit     # unit tests only
```

What is covered:

| File | Module under test | Why it matters |
| --- | --- | --- |
| `tree-utils.test.ts` | `editor/componentNodeTreeUtils.ts` | Add/delete/update/extract are the core tree mutations. Bugs here corrupt saved files. |
| `drop-utils.test.ts` | `editor/componentNodeDropUtils.ts` | Hit-testing decides which container a dragged node lands in. |
| `component-store.test.ts` | `editor/componentNodeStore.ts` | Zustand actions: selection, reparenting, cycle prevention, canvas config. |
| `ai-layout-service.test.ts` | `services/aiLayoutService.ts` | Auth header, error mapping, timeout and offline behaviour. |
| `export-output.test.ts` | `export/treeToReactNative.ts` | Parses the generated TSX with Babel and asserts a student can paste it in without fixing it: valid JSX, no style props on the wrong element, no dead buttons, PascalCase component name. |

The tests run in a plain Node environment. Anything that touches native modules
(`expo-sqlite`, `expo-file-system`, `expo-image-picker`) is intentionally out of
scope until there is a mocked adapter for it — mocking those would test the mock,
not the app.

## 2. Quality audit (`tests/quality`)

A dependency-free static audit. Point it at the repo, it prints a scorecard.

```bash
npm run test:audit
node tests/quality/audit.mjs --json   # machine readable
npm run test:preview                  # print the code the exporter produces
```

It checks:

- **inventory** — lines and files per layer
- **size** — files over 300 loc
- **type safety** — `any`, `@ts-ignore`
- **hygiene** — `console.*`, `debugger`, TODO/FIXME
- **architecture** — imports that point "upwards" between layers
  (`data → editor → services → components → app`)
- **naming** — PascalCase components, camelCase modules, `use*` hooks
- **documentation** — comment density
- **structure** — duplicate export names, deep relative imports
- **tests** — which core modules are exercised by `tests/unit`

Exit code is non-zero below 60, so it can gate CI.

## Adding a test

1. Create `tests/unit/<module>.test.ts`.
2. Import through the `@/` alias (configured in `vitest.config.mts`).
3. `npm test`.

Tests should describe behaviour, not implementation. If a test needs three mocks
to run, that module probably has too many responsibilities — worth a look.
