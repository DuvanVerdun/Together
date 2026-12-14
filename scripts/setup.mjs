/** Creates .dev.vars and applies local migrations. CI=true skips wrangler's prompt. */
import { execSync } from 'node:child_process'
import { copyFileSync, existsSync } from 'node:fs'

if (!existsSync('.dev.vars')) {
  copyFileSync('.dev.vars.example', '.dev.vars')
  console.log('Created .dev.vars (edit it to change names and passwords).')
}

execSync('npx wrangler d1 migrations apply accpal --local', {
  stdio: 'inherit',
  env: { ...process.env, CI: 'true' },
})
