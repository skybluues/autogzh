// Zip the built dist/ folder into autogzh-{version}.zip for Chrome Web Store upload.
import { execSync } from 'node:child_process'
import { readFileSync, existsSync, rmSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const distDir = resolve(root, 'dist')
const outFile = resolve(root, `autogzh-${pkg.version}.zip`)

if (!existsSync(distDir)) {
  console.error('dist/ not found. Run `npm run build` first.')
  process.exit(1)
}

// Remove the CRXJS-generated _metadata folder before zipping. Chrome Web
// Store generates its own _metadata during install; shipping one can confuse
// the review process.
const metadataDir = resolve(distDir, '_metadata')
if (existsSync(metadataDir)) {
  rmSync(metadataDir, { recursive: true, force: true })
  console.log('Removed dist/_metadata before zipping.')
}

// Use PowerShell Compress-Archive on Windows, zip on others.
const cmd =
  process.platform === 'win32'
    ? `powershell -NoProfile -Command "Compress-Archive -Path '${distDir}\\*' -DestinationPath '${outFile}' -Force"`
    : `cd "${distDir}" && zip -r "${outFile}" .`
execSync(cmd, { stdio: 'inherit' })
console.log(`Created ${outFile}`)
