import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const destination = join(root, 'integrations/geohi-data')
const migrationNames = (await readdir(join(root, 'migrations')))
  .filter((name) => name.endsWith('.sql'))
  .sort()
const files = [
  ['server/db/schema.ts', 'schema.ts'],
  ['docs/geohi-data-schema.md', 'README.md'],
  ['docs/ingestion-api.md', 'ingestion-api.md'],
  ...migrationNames.map((name) => [`migrations/${name}`, `migrations/${name}`])
]
const checksums = {}

await mkdir(join(destination, 'migrations'), { recursive: true })

for (const [source, target] of files) {
  const sourcePath = join(root, source)
  await copyFile(sourcePath, join(destination, target))
  checksums[target] = createHash('sha256').update(await readFile(sourcePath)).digest('hex')
}

const { dependencies } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
await writeFile(join(destination, 'manifest.json'), `${JSON.stringify({
  source: 'geohi-front/server/db/schema.ts',
  dependencies: { 'drizzle-orm': dependencies['drizzle-orm'], pg: dependencies.pg },
  checksums
}, null, 2)}\n`)

console.log('Exported geohi-data schema bundle to integrations/geohi-data')
