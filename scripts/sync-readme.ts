import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const SOURCES = [
  'README.md',
  'README_CN.md',
] as const

const TARGETS = [
  'packages/flash-debug',
  'packages/cli',
] as const

const NOTICE = '<!-- Synced from the repository root by scripts/sync-readme.ts. Do not edit directly. -->'

// Package README files are rendered on npm, where repository-relative links and
// asset paths do not resolve. Point them at GitHub instead.
const REPOSITORY_URL = 'https://github.com/flash-debug-js/flash-debug'
const RAW_ASSET_BASE = 'https://raw.githubusercontent.com/flash-debug-js/flash-debug/main/'

const IMAGE_PATTERN = /!\[([^\]]*)\]\(([^)\s]+)\)/g
const LINK_PATTERN = /(?<!!)\[([^\]]*)\]\(([^)\s]+)\)/g

const HAS_SCHEME = /^[a-z][\d+.a-z-]*:/i

function isExternal(target: string): boolean {
  return target.startsWith('#') || HAS_SCHEME.test(target)
}

function normalizePath(target: string): string {
  return target.replace(/^\.?\//, '')
}

/** Rewrite repository-relative image and link targets to absolute GitHub URLs. */
function rewriteAssetPaths(content: string): string {
  return content
    .replace(IMAGE_PATTERN, (match, alt: string, target: string) => {
      if (isExternal(target))
        return match
      return `![${alt}](${RAW_ASSET_BASE}${normalizePath(target)})`
    })
    .replace(LINK_PATTERN, (match, text: string, target: string) => {
      if (isExternal(target))
        return match
      return `[${text}](${REPOSITORY_URL}/blob/main/${normalizePath(target)})`
    })
}

async function main(): Promise<void> {
  const checkOnly = process.argv.includes('--check')
  const stale: string[] = []

  for (const file of SOURCES) {
    const source = await readFile(resolve(repoRoot, file), 'utf8')
    const content = `${NOTICE}\n\n${rewriteAssetPaths(source)}`

    for (const target of TARGETS) {
      const path = resolve(repoRoot, target, file)
      const current = await readFile(path, 'utf8').catch(() => null)

      if (current === content)
        continue

      if (checkOnly) {
        stale.push(`${target}/${file}`)
        continue
      }

      await writeFile(path, content)
      process.stdout.write(`synced  ${target}/${file}\n`)
    }
  }

  if (stale.length > 0) {
    process.stderr.write(`outdated README files:\n${stale.map(item => `  ${item}`).join('\n')}\n`)
    process.stderr.write('run `pnpm sync:readme` to update them\n')
    process.exitCode = 1
  }
}

await main()
