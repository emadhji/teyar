import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const random = () => randomBytes(32).toString('hex')
const template = readFileSync('.env.example', 'utf8')
writeFileSync(
  '.env',
  template
    .replaceAll('replace_with_random_hex', random())
    .replace('replace_with_at_least_32_random_bytes', random())
    .replace('replace_with_local_demo_password', random().slice(0, 20)),
  { flag: 'wx', mode: 0o600 },
)
