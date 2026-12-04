import { execFileSync } from 'node:child_process'
import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const sourceDirectory = fileURLToPath(new URL('../src/', import.meta.url))

async function findJavaScriptFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(entries.map((entry) => {
    const entryPath = path.join(directory, entry.name)
    return entry.isDirectory()
      ? findJavaScriptFiles(entryPath)
      : entry.name.endsWith('.js') ? [entryPath] : []
  }))
  return nested.flat()
}

const files = await findJavaScriptFiles(sourceDirectory)
for (const file of files) execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' })
console.log(`Checked ${files.length} backend modules.`)
