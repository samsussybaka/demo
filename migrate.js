import pg from 'pg'
import { readdir, readFile } from 'node:fs/promises'

if (!process.env.DATABASE_URL) throw Error('DATABASE_URL required')
const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
try {
  await client.query('BEGIN')
  await client.query('SELECT pg_advisory_xact_lock(72491002)')
  await client.query('CREATE TABLE IF NOT EXISTS customer_migration (version text PRIMARY KEY)')
  const directory = new URL('./migrations/', import.meta.url)
  for (const version of (await readdir(directory)).filter(name => /^\d+_.*\.sql$/.test(name)).sort()) {
    const result = await client.query('INSERT INTO customer_migration VALUES ($1) ON CONFLICT DO NOTHING', [version])
    if (result.rowCount) await client.query(await readFile(new URL(version, directory), 'utf8'))
  }
  await client.query('COMMIT')
} finally {
  await client.end()
}
