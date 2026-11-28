import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const reportPath = 'docs/audits/repository-code-quality-2026-11-28.md'
const outputPath = 'docs/audits/repository-code-quality.html'
const report = await readFile(reportPath, 'utf8')
const scoreTable = report.match(/\| App \| Score \|[\s\S]*?\n\n/)
if (!scoreTable) throw new Error(`Could not find app scores in ${reportPath}`)
const scores = [...scoreTable[0].matchAll(/^\| \[([^\]]+)\]\([^)]*\) \| (\d+)\/10 \|/gm)]
  .map(([, app, score]) => ({ app, score: Number(score) }))

const appDirs = ['api', 'backend', 'cms', 'mcp', 'mock-api', 'public-web', 'web']
const packageDirs = (await readdir('packages', { withFileTypes: true }))
  .filter((entry) => entry.isDirectory()).map((entry) => entry.name)
const readPackage = async (dir) => JSON.parse(await readFile(`${dir}/package.json`, 'utf8'))
const packages = await Promise.all(packageDirs.map(async (dir) => ({ dir, ...(await readPackage(`packages/${dir}`)) })))
const apps = await Promise.all(appDirs.map(async (dir) => ({ dir, ...(await readPackage(`apps/${dir}`)) })))

async function sourceFiles(root) {
  const files = []
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'dist' || entry.name === 'build') continue
      const file = path.join(dir, entry.name)
      if (entry.isDirectory()) await walk(file)
      else if (/\.[cm]?[jt]sx?$/.test(entry.name)) files.push(file)
    }
  }
  await walk(root)
  return files
}

const workspacePackages = new Map(packages.map(({ name, dir }) => [name, dir]))
const links = []
const hotspots = []
for (const app of apps) {
  const dependencies = { ...app.dependencies, ...app.devDependencies }
  for (const name of Object.keys(dependencies)) if (workspacePackages.has(name)) links.push([app.dir, workspacePackages.get(name), 'manifest'])
  for (const file of await sourceFiles(`apps/${app.dir}`)) {
    const content = await readFile(file, 'utf8')
    const lines = content.split('\n').length
    if (lines >= 250) hotspots.push({ file, lines })
    for (const [, name] of content.matchAll(/from\s+['"](@tcg\/[\w-]+)/g)) {
      if (workspacePackages.has(name)) links.push([app.dir, workspacePackages.get(name), 'source import'])
    }
  }
}
const uniqueLinks = [...new Map(links.map((link) => [link.join(':'), link])).values()]
hotspots.sort((a, b) => b.lines - a.lines)

const coverage = apps.map(({ dir, name }) => {
  const candidates = [`apps/${dir}/coverage/coverage-summary.json`, `apps/${dir}/coverage/coverage-final.json`]
  return { app: dir, name, candidate: candidates[0] }
})
for (const item of coverage) {
  try {
    const data = JSON.parse(await readFile(item.candidate, 'utf8'))
    const totals = data.total ?? Object.values(data).reduce((sum, row) => {
      if (row?.lines && row?.branches) {
        for (const key of ['lines', 'branches']) {
          sum[key].covered += row[key].covered
          sum[key].total += row[key].total
        }
      } else if (row?.s && row?.statementMap) {
        sum.lines.total += Object.keys(row.statementMap).length
        sum.lines.covered += Object.values(row.s).filter((count) => count > 0).length
        for (const counts of Object.values(row.b ?? {})) {
          sum.branches.total += counts.length
          sum.branches.covered += counts.filter((count) => count > 0).length
        }
      }
      return sum
    }, { lines: { covered: 0, total: 0 }, branches: { covered: 0, total: 0 } })
    item.lines = totals.lines
    item.branches = totals.branches
  } catch { /* Coverage is optional; never run app suites during graph generation. */ }
}

const findings = [...report.matchAll(/^### (P[123]) · ([^\n]+)|^\| (F\d+) \|/gm)]
let severity = 'P1'
const findingRows = []
for (const match of findings) {
  if (match[1]) severity = match[1]
  else findingRows.push({ id: match[3], severity })
}
const p3 = (report.match(/\*\*F21\.\*\*/g) ?? []).length
if (p3) findingRows.push({ id: 'F21', severity: 'P3' })

const esc = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const pct = (part) => part?.total ? `${Math.round(part.covered / part.total * 100)}%` : 'n/a'
const scoreRows = scores.map(({ app, score }) => `<tr><th>${esc(app)}</th><td><meter min="0" max="10" value="${score}"></meter> ${score}/10</td><td>Not separately scored</td><td>Not separately scored</td><td>Not separately scored</td><td>Not separately scored</td></tr>`).join('')
const coverageRows = coverage.map(({ app, name, lines, branches, candidate }) => `<tr><th>${esc(app)}</th><td>${pct(lines)}</td><td>${pct(branches)}</td><td>${lines ? `${lines.covered}/${lines.total}` : `No coverage file (${esc(candidate)})`}</td></tr>`).join('')
const linkRows = uniqueLinks.map(([app, pkg, source]) => `<tr><td>${esc(app)}</td><td>→</td><td>${esc(pkg)}</td><td>${esc(source)}</td></tr>`).join('') || '<tr><td colspan="4">No workspace package links found</td></tr>'
const hotRows = hotspots.slice(0, 25).map(({ file, lines }) => `<tr><td><code>${esc(file)}</code></td><td>${lines}</td></tr>`).join('')
const findingCounts = ['P1', 'P2', 'P3'].map((level) => `<li>${level}: ${findingRows.filter((item) => item.severity === level).length}</li>`).join('')

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Repository quality graphs</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:1100px;margin:32px auto;padding:0 20px;color:#172033}h1{font-size:30px}section{margin:32px 0;padding:20px;border:1px solid #dce2eb;border-radius:12px}table{border-collapse:collapse;width:100%;margin-top:12px}th,td{text-align:left;padding:8px;border-bottom:1px solid #e6eaf0}meter{width:140px;accent-color:#3569d4}.muted{color:#586579}code{overflow-wrap:anywhere}li{display:inline-block;margin-right:30px}a{color:#245bc0}</style>
<h1>Repository code quality</h1><p class="muted">Generated from source and the <a href="repository-code-quality-2026-11-28.md">qualitative audit</a>. Estimates and source metrics; not a release gate.</p>
<section><h2>App scorecard</h2><p class="muted">Overall score comes from the audit. Correctness, safety, tests, maintainability, and operations were not separately scored there.</p><table><thead><tr><th>App</th><th>Review score</th><th>Correctness</th><th>Safety</th><th>Tests</th><th>Maintainability / operations</th></tr></thead><tbody>${scoreRows}</tbody></table></section>
<section><h2>Test coverage</h2><p class="muted">Reads existing Istanbul/Jest/Vitest coverage summaries. No tests are run. Generate coverage with each app’s supported test runner first.</p><table><thead><tr><th>App</th><th>Lines</th><th>Branches</th><th>Coverage source</th></tr></thead><tbody>${coverageRows}</tbody></table></section>
<section><h2>Dependency map</h2><p class="muted">Workspace package links from manifests and direct @tcg imports found in source. Other import aliases and indirect dependencies are not resolved.</p><table><thead><tr><th>App</th><th></th><th>Shared package</th><th>Evidence</th></tr></thead><tbody>${linkRows}</tbody></table></section>
<section><h2>Complexity hotspots</h2><p class="muted">Largest source files by line count (250+ lines), a size proxy only. Function complexity needs ESLint complexity or SonarQube.</p><table><thead><tr><th>File</th><th>Lines</th></tr></thead><tbody>${hotRows || '<tr><td colspan="2">No files over threshold</td></tr>'}</tbody></table></section>
<section><h2>Findings by severity</h2><p class="muted">Open finding IDs counted from audit priority sections.</p><ul>${findingCounts}</ul><table><thead><tr><th>Finding</th><th>Severity</th></tr></thead><tbody>${findingRows.map(({ id, severity }) => `<tr><td>${id}</td><td>${severity}</td></tr>`).join('')}</tbody></table></section>
</html>`
await writeFile(outputPath, html)
console.log(`Wrote ${outputPath}`)
