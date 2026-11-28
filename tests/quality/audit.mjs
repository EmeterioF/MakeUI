#!/usr/bin/env node
/**
 * Static code-quality audit for the MakeUI app.
 *
 * No dependencies on purpose: this runs in CI, on a fresh clone, before
 * `npm install` if you want. It reads source only, never executes app code.
 *
 *   node tests/quality/audit.mjs
 *   node tests/quality/audit.mjs --json
 */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, extname, basename, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))

const SOURCE_DIRS = ['app', 'components', 'editor', 'data', 'services', 'hooks', 'renderer', 'export']
const IGNORED_DIRS = new Set(['node_modules', '.git', '.expo', '.idea', '.gitnexus', 'dist', 'assets', 'tests'])
const CODE_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs'])

// Layers may only depend "downwards". A violation is importing a higher layer.
const LAYER_ORDER = { data: 0, export: 0, editor: 1, renderer: 1, services: 2, hooks: 2, components: 3, app: 4 }

const COLORS = process.stdout.isTTY && !process.env.NO_COLOR
const c = (code, text) => (COLORS ? `\u001b[${code}m${text}\u001b[0m` : text)
const bold = (t) => c('1', t)
const dim = (t) => c('2', t)
const green = (t) => c('32', t)
const yellow = (t) => c('33', t)
const red = (t) => c('31', t)
const cyan = (t) => c('36', t)

function walk(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue
      walk(full, out)
    } else if (CODE_EXT.has(extname(entry.name))) {
      out.push(full)
    }
  }
  return out
}

const files = SOURCE_DIRS.flatMap((dir) => walk(join(ROOT, dir)))
const tests = walk(join(ROOT, 'tests'))

const analyze = (file) => {
  const text = readFileSync(file, 'utf8')
  const lines = text.split(/\r?\n/)
  const codeLines = lines.filter((l) => l.trim().length > 0)
  const commentLines = lines.filter((l) => /^\s*(\/\/|\/\*|\*)/.test(l))
  const rel = relative(ROOT, file).replaceAll('\\', '/')
  const layer = rel.split('/')[0]

  // `import type` is compile-time only, so it never creates a runtime dependency.
  const importRe = /import\s+(type\s+)?[\s\S]*?from\s+['"]([^'"]+)['"]/g
  const parsedImports = [...text.matchAll(importRe)].map((m) => ({ spec: m[2], typeOnly: Boolean(m[1]) }))
  const imports = parsedImports.map((i) => i.spec)
  const valueImports = parsedImports.filter((i) => !i.typeOnly).map((i) => i.spec)
  const exports = [...text.matchAll(/export\s+(?:async\s+)?(?:const|function|class|type|interface|enum)\s+([A-Za-z0-9_]+)/g)].map(
    (m) => m[1],
  )

  // Generated-code templates legitimately contain TODO markers, so strip
  // string literals before counting unfinished work in the source itself.
  const withoutStrings = text.replace(/'[^'\n]*'|"[^"\n]*"|`[^`]*`/g, '')

  return {
    rel,
    layer,
    file,
    size: lines.length,
    loc: codeLines.length,
    comments: commentLines.length,
    commentRatio: codeLines.length ? commentLines.length / codeLines.length : 0,
    imports,
    valueImports,
    exports,
    console: (text.match(/\bconsole\.(log|debug|info|warn)\b/g) ?? []).length,
    todo: (withoutStrings.match(/\b(TODO|FIXME|HACK|XXX)\b/g) ?? []).length,
    anys: (text.match(/:\s*any\b|<any>|\bas\s+any\b/g) ?? []).length,
    tsIgnores: (text.match(/@ts-(ignore|expect-error)/g) ?? []).length,
    debugger: (text.match(/\bdebugger\b/g) ?? []).length,
    deepRelative: imports.filter((i) => i.startsWith('../../')).length,
    defaultExports: (text.match(/export\s+default\b/g) ?? []).length,
    isComponent: /\.tsx$/.test(file) && rel.startsWith('components/'),
    isHook: basename(file).startsWith('use'),
  }
}

const stats = files.map(analyze)
const totalLoc = stats.reduce((sum, s) => sum + s.loc, 0)

// ---------------------------------------------------------------- inventory
const byLayer = {}
for (const s of stats) {
  byLayer[s.layer] ??= { files: 0, loc: 0 }
  byLayer[s.layer].files += 1
  byLayer[s.layer].loc += s.loc
}

// ---------------------------------------------------------------- checks
function layeringViolations() {
  const found = []
  for (const s of stats) {
    for (const spec of s.valueImports) {
      if (!spec.startsWith('@/')) continue
      const target = spec.slice(2).split('/')[0]
      if (!(target in LAYER_ORDER) || !(s.layer in LAYER_ORDER)) continue
      if (LAYER_ORDER[target] > LAYER_ORDER[s.layer]) {
        found.push({ file: s.rel, imports: spec, from: s.layer, to: target })
      }
    }
  }
  return found
}

function namingViolations() {
  const found = []
  for (const s of stats) {
    const name = basename(s.file)
    const bare = name.replace(/\.(ts|tsx|js|jsx|mjs)$/, '')
    if (s.isComponent && !/^[A-Z]/.test(bare)) {
      found.push({ file: s.rel, rule: 'component files should be PascalCase' })
    }
    if (s.layer === 'app' && /^[A-Z]/.test(bare) && !name.includes('_layout')) {
      found.push({ file: s.rel, rule: 'route files should be kebab-case' })
    }
    if (['editor', 'data', 'services'].includes(s.layer) && !s.isHook && /^[A-Z]/.test(bare)) {
      found.push({ file: s.rel, rule: `${s.layer} modules should be camelCase` })
    }
    if (s.isHook && !/^use[A-Z]/.test(bare)) {
      found.push({ file: s.rel, rule: 'hook files should start with use' })
    }
  }
  return found
}

function duplicateExports() {
  const seen = new Map()
  for (const s of stats) {
    for (const name of s.exports) {
      if (!seen.has(name)) seen.set(name, [])
      seen.get(name).push(s.rel)
    }
  }
  return [...seen.entries()].filter(([, where]) => where.length > 1).map(([name, where]) => ({ name, where }))
}

// Source modules that a test file references (directly or through an import chain).
function testedModules() {
  const tested = new Set()
  for (const test of tests) {
    const text = readFileSync(test, 'utf8')
    for (const m of text.matchAll(/from\s+['"]@\/([^'"]+)['"]/g)) {
      const candidate = `${m[1]}.ts`
      if (files.some((f) => relative(ROOT, f).replaceAll('\\', '/') === candidate)) tested.add(candidate)
    }
  }
  return tested
}

const testable = stats.filter((s) => ['editor', 'services', 'data', 'export', 'hooks'].includes(s.layer))
const covered = testedModules()
const coverageRatio = testable.length ? testable.filter((s) => covered.has(s.rel)).length / testable.length : 0

// ---------------------------------------------------------------- score
const layerViolations = layeringViolations()
const namingIssues = namingViolations()
const dupes = duplicateExports()
const totals = {
  console: stats.reduce((n, s) => n + s.console, 0),
  todo: stats.reduce((n, s) => n + s.todo, 0),
  anys: stats.reduce((n, s) => n + s.anys, 0),
  tsIgnores: stats.reduce((n, s) => n + s.tsIgnores, 0),
  debugger: stats.reduce((n, s) => n + s.debugger, 0),
  deepRelative: stats.reduce((n, s) => n + s.deepRelative, 0),
}
const oversized = stats.filter((s) => s.loc > 300).sort((a, b) => b.loc - a.loc)
const avgCommentRatio = stats.reduce((sum, s) => sum + s.commentRatio, 0) / stats.length
const clamp = (n, max) => Math.max(0, Math.min(max, n))

const scorecard = {
  tests: clamp(Math.round(coverageRatio * 20), 20),
  typing: clamp(15 - totals.anys * 2 - totals.tsIgnores * 5, 15),
  layering: clamp(15 - layerViolations.length * 3, 15),
  naming: clamp(Math.round(15 - namingIssues.length * 1.5), 15),
  size: clamp(10 - oversized.length * 2, 10),
  docs: clamp(Math.round((avgCommentRatio / 0.06) * 10), 10),
  hygiene: clamp(Math.round(10 - totals.console * 0.8 - totals.todo * 1 - totals.debugger * 5), 10),
  api: clamp(5 - dupes.length, 5),
}
const SCORE_MAX = { tests: 20, typing: 15, layering: 15, naming: 15, size: 10, docs: 10, hygiene: 10, api: 5 }
const score = Object.values(scorecard).reduce((a, b) => a + b, 0)
const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F'
const verdict =
  score >= 85
    ? 'Production ready. Keep it this way.'
    : score >= 70
      ? 'Solid. The remaining items are cleanup, not design problems.'
      : score >= 55
        ? 'Readable and modular, but thin on tests and inconsistent in places.'
        : score >= 40
          ? 'Works, but a new developer will pay for it. Fix the cheap items first.'
          : 'High friction. Start with tests and layer violations.'

// ---------------------------------------------------------------- report
const pad = (v, n) => String(v).padEnd(n)
const num = (v, n) => String(v).padStart(n)

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ score, grade, scorecard, totals, files: stats.map((s) => ({ ...s, file: undefined })) }, null, 2))
  process.exit(0)
}

console.log('')
console.log(bold('  MakeUI — code quality audit'))
console.log(dim(`  ${files.length} source files · ${totalLoc} lines of code · ${tests.length} test files`))
console.log('')

console.log(bold('  INVENTORY'))
for (const [layer, data] of Object.entries(byLayer).sort((a, b) => b[1].loc - a[1].loc)) {
  const bar = '█'.repeat(Math.max(1, Math.round((data.loc / totalLoc) * 28)))
  console.log(`  ${pad(layer, 12)} ${num(data.loc, 5)} loc  ${dim(bar)} ${dim(`${data.files} files`)}`)
}
console.log('')

console.log(bold('  LARGEST FILES'))
for (const s of [...stats].sort((a, b) => b.loc - a.loc).slice(0, 6)) {
  const flag = s.loc > 300 ? red('  > 300 loc') : ''
  console.log(`  ${pad(s.rel, 52)} ${num(s.loc, 4)} loc${flag}`)
}
console.log('')

const check = (label, value, verdict) => console.log(`  ${pad(label, 34)} ${pad(value, 22)} ${verdict}`)

console.log(bold('  CHECKS'))
check(
  'tested modules',
  `${covered.size}/${testable.length} core modules`,
  coverageRatio >= 0.5 ? green('ok') : coverageRatio > 0 ? yellow('partial') : red('none'),
)
check('explicit any / @ts-ignore', `${totals.anys} any · ${totals.tsIgnores} ignores`, totals.anys + totals.tsIgnores === 0 ? green('clean') : yellow('review'))
check('console noise', `${totals.console} calls`, totals.console === 0 ? green('clean') : yellow('strip for prod'))
check('debugger statements', `${totals.debugger}`, totals.debugger === 0 ? green('clean') : red('remove'))
check('unfinished markers', `${totals.todo} TODO/FIXME`, totals.todo === 0 ? green('clean') : yellow('tracked debt'))
check('files over 300 loc', `${oversized.length}`, oversized.length === 0 ? green('ok') : yellow('consider splitting'))
check('layer violations', `${layerViolations.length}`, layerViolations.length === 0 ? green('clean') : red('fix'))
check('naming violations', `${namingIssues.length}`, namingIssues.length === 0 ? green('clean') : yellow('review'))
check('duplicate export names', `${dupes.length}`, dupes.length === 0 ? green('clean') : yellow('ambiguous API'))
check('deep relative imports', `${totals.deepRelative}`, totals.deepRelative === 0 ? green('uses aliases') : yellow('use @/'))
check('comment density', `${Math.round(avgCommentRatio * 100)}%`, avgCommentRatio >= 0.05 ? green('good') : yellow('sparse'))
console.log('')

if (layerViolations.length) {
  console.log(bold('  LAYERING'))
  for (const v of layerViolations.slice(0, 10)) console.log(`  ${red('✗')} ${v.file} → ${v.imports} walls: ${v.from} → ${v.to}`)
  console.log('')
}

if (dupes.length) {
  console.log(bold('  DUPLICATE EXPORTS'))
  for (const d of dupes.slice(0, 10)) console.log(`  ${yellow('!')} ${d.name} → ${d.where.join(', ')}`)
  console.log('')
}

if (namingIssues.length) {
  console.log(bold('  NAMING'))
  for (const n of namingIssues.slice(0, 10)) console.log(`  ${yellow('!')} ${n.file} — ${n.rule}`)
  console.log('')
}

console.log(bold('  SCORECARD'))
const labels = {
  tests: 'automated tests',
  typing: 'type safety',
  layering: 'architecture layers',
  naming: 'naming consistency',
  size: 'file size discipline',
  docs: 'inline documentation',
  hygiene: 'log / todo hygiene',
  api: 'single source of truth',
}
for (const [key, value] of Object.entries(scorecard)) {
  const max = SCORE_MAX[key]
  const bar = '█'.repeat(value) + dim('░'.repeat(max - value))
  console.log(`  ${pad(labels[key], 24)} ${bar} ${num(value, 2)}/${max}`)
}
console.log('')
console.log(`  ${bold('SCORE')} ${bold(String(score))}/100 ${bold(grade)}  ${dim(verdict)}`)
console.log('')
process.exit(score >= 55 ? 0 : 1)
