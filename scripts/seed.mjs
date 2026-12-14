/** Loads the demo data around today's local date. The database only knows UTC. */
import { execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const today = new Date().toLocaleDateString('en-CA')
mkdirSync('.wrangler', { recursive: true })
const sql = readFileSync('scripts/seed.sql', 'utf8').replaceAll('{today}', today)
writeFileSync('.wrangler/seed.sql', sql)

execSync('npx wrangler d1 execute accpal --local --file=.wrangler/seed.sql', { stdio: 'inherit' })
