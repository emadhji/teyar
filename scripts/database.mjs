import { spawnSync } from 'node:child_process'
import { mkdirSync, openSync, closeSync, renameSync } from 'node:fs'
import { join } from 'node:path'
const url = new URL(process.env.DATABASE_URL)
if (!['localhost', '127.0.0.1'].includes(url.hostname) || url.search)
  throw Error('Use a local PostgreSQL database URL without parameters')
const env = {
  ...process.env,
  PGHOST: url.hostname,
  PGPORT: url.port || '5432',
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
}
function run(name, args, input = 'ignore', output = 'inherit') {
  const exe = process.env.PG_BIN
    ? join(process.env.PG_BIN, name + (process.platform === 'win32' ? '.exe' : ''))
    : name
  const result = spawnSync(exe, args, { env, stdio: [input, output, 'inherit'] })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(name + ' failed')
}
const [mode, file, target] = process.argv.slice(2)
if (mode === 'backup') {
  mkdirSync('backups', { recursive: true, mode: 0o700 })
  const dest = 'backups/teyar-' + Date.now() + '.dump'
  const fd = openSync(dest + '.partial', 'wx', 0o600)
  try {
    run(
      'pg_dump',
      ['-Fc', '--no-owner', '--no-acl', '--dbname', decodeURIComponent(url.pathname.slice(1))],
      'ignore',
      fd,
    )
  } finally {
    closeSync(fd)
  }
  renameSync(dest + '.partial', dest)
  console.log(dest)
} else if (mode === 'restore' && file && /^teyar_restore_[a-z0-9_]{1,40}$/.test(target)) {
  const fd = openSync(file, 'r')
  try {
    run('createdb', ['--template=template0', target])
    run('pg_restore', ['--single-transaction', '--no-owner', '--no-acl', '--dbname', target], fd)
    run('psql', [
      '-X',
      '-v',
      'ON_ERROR_STOP=1',
      '-d',
      target,
      '-c',
      'UPDATE sessions SET "revokedAt"=now() WHERE "revokedAt" IS NULL',
    ])
    console.log('Restored to ' + target)
  } finally {
    closeSync(fd)
  }
} else throw Error('Use pnpm db:restore backups/name.dump teyar_restore_new')
