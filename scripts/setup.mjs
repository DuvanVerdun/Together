// Prepares local development: creates .dev.vars and applies database migrations.
import { execSync } from 'node:child_process'
import { copyFileSync, existsSync } from 'node:fs'

if (!existsSync('.dev.vars')) {
  copyFileSync('.dev.vars.example', '.dev.vars')
  console.log('Created .dev.vars (edit it to change names and passwords).')
}

// CI=true makes wrangler apply local migrations without asking for confirmation.
execSync('npx wrangler d1 migrations apply accpal --local', {
  stdio: 'inherit',
  env: { ...process.env, CI: 'true' },
})
