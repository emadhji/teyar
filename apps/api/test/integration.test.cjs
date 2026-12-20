const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { randomUUID } = require('node:crypto')
const { PrismaClient, Prisma } = require('@prisma/client')
const { createApp } = require('../dist/main')
const { calculate, needsReview } = require('../dist/modules/billing/charges')
const schema = 'test_' + randomUUID().replaceAll('-', '')
const url = new URL(process.env.DATABASE_URL)
if (process.env.NODE_ENV === 'production' || !['localhost', '127.0.0.1'].includes(url.hostname))
  throw Error('Use a local development database')
url.searchParams.set('schema', schema)
process.env.DATABASE_URL = url.href
process.env.ENABLE_DEMO_PAYMENTS = 'true'
const db = new PrismaClient()
let app, base, user, admin, accountant
function request(path, token, body) {
  return fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}
async function ok(path, token, body) {
  const res = await request(path, token, body)
  assert.ok(res.ok, path + ' returned ' + res.status)
  return res.json()
}
const login = (name) =>
  ok('/auth/login', null, { email: name + '@teyar.test', password: process.env.SEED_PASSWORD })
before(async () => {
  execFileSync('prisma', ['migrate', 'deploy'])
  execFileSync('tsx', ['prisma/seed.ts'])
  execFileSync('tsx', ['prisma/seed.ts'])
  app = await createApp()
  await app.listen(0, '127.0.0.1')
  base = (await app.getUrl()) + '/api'
  user = (await login('user01')).accessToken
  accountant = (await login('accountant')).accessToken
  admin = (await login('admin')).accessToken
})
after(async () => {
  await app?.close()
  // Only the unique, test-owned schema is discarded.
  await db.$executeRawUnsafe('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE')
  await db.$disconnect()
})
test('tier boundaries and review threshold', () => {
  const tiers = [
    { fromKwh: 0, price: 100 },
    { fromKwh: 200, price: 200 },
  ]
  for (const [kwh, total] of [
    [0, 0],
    [200, 20000],
    [280, 36000],
  ])
    assert.equal(calculate(new Prisma.Decimal(kwh), tiers).total, total)
  assert.equal(needsReview(150, [100, 100, 100]), false)
  assert.equal(needsReview(151, [100, 100, 100]), true)
})
test('repeatable imports, no missing-reading invoice, review separated', async () => {
  assert.equal((await ok('/health')).database, 'connected')
  assert.equal(await db.reading.count(), 7316)
  assert.equal(await db.invoice.count(), 119)
  assert.equal(await db.invoice.count({ where: { meterNo: '100237', cycleId: '2026-06' } }), 0)
  assert.equal(await db.invoice.count({ where: { status: 'REVIEW' } }), 1)
  assert.equal((await ok('/meters', admin)).length, 20)
  assert.equal((await ok('/reports', admin)).meters.length, 2)
  assert.equal((await ok('/tariffs', user)).length, 2)
  assert.equal((await ok('/cycles', user)).length, 6)
})
test('role, ownership and staff area boundaries', async () => {
  assert.equal((await request('/meters')).status, 401)
  assert.equal((await request('/users', user)).status, 403)
  assert.equal((await ok('/meters', user)).length, 1)
  assert.equal((await ok('/meters', accountant)).length, 5)
  assert.equal((await ok('/meters/100234/readings', user)).length, 366)
  assert.equal((await ok('/meters/100235/readings', user)).length, 0)
  assert.equal((await ok('/invoices', user)).length, 5)
  const other = await db.invoice.findFirstOrThrow({ where: { meterNo: '100235', status: 'DRAFT' } })
  assert.equal((await request('/invoices/' + other.id + '/approve', accountant, {})).status, 404)
  assert.equal(
    (await request('/faults', user, { meterNo: '100235', description: 'بلاغ تجريبي' })).status,
    404,
  )
  await ok('/faults', user, { meterNo: '100234', description: 'بلاغ تجريبي' })
  assert.equal((await ok('/faults', admin)).length, 1)
})
test('approval, rollback on insufficient funds, replay and concurrent payments', async () => {
  const bill = (await ok('/invoices', accountant)).find(
    (b) => b.meterNo === '100234' && b.status === 'DRAFT',
  )
  assert.equal(bill.total, 36000)
  const route = '/invoices/' + bill.id
  await ok(route + '/approve', accountant, {})
  assert.equal((await ok('/notifications', user)).length, 2)
  assert.equal(
    (await request(route + '/pay', user, { password: process.env.SEED_PASSWORD })).status,
    409,
  )
  assert.equal((await db.invoice.findUnique({ where: { id: bill.id } })).status, 'ISSUED')
  const body = { password: process.env.SEED_PASSWORD, amount: 50000, requestId: randomUUID() }
  await ok('/wallet/topups', user, body)
  assert.equal((await request('/wallet/topups', user, body)).status, 409)
  const pay = () => request(route + '/pay', user, { password: process.env.SEED_PASSWORD })
  const results = await Promise.all([pay(), pay()])
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 404])
  const wallet = await ok('/wallet', user)
  assert.equal(wallet.balance, 14000)
  assert.equal(wallet.entries.length, 2)
  assert.equal((await ok('/payments', user)).length, 1)
  assert.equal((await ok('/audit-logs', admin)).filter((a) => a.action === 'PAY').length, 1)
  await ok('/objections', user, { invoiceId: bill.id, reason: 'تحقق من الاستهلاك' })
  assert.equal((await ok('/objections', accountant)).length, 1)
  await assert.rejects(
    db.walletTransaction.delete({ where: { id: wallet.entries[1].id } }),
    /append-only/,
  )
  await assert.rejects(
    db.wallet.update({ where: { subscriberId: wallet.subscriberId }, data: { balance: -1 } }),
  )
})
test('rotated sessions and logout are reflected immediately', async () => {
  const original = await login('user02')
  const next = await ok('/auth/refresh', null, { refreshToken: original.refreshToken })
  assert.equal((await request('/auth/me', original.accessToken)).status, 401)
  assert.equal((await ok('/auth/me', next.accessToken)).role, 'SUBSCRIBER')
  assert.equal((await request('/auth/logout', next.accessToken, {})).status, 204)
  assert.equal((await request('/auth/me', next.accessToken)).status, 401)
})

test('estimates use the tariff in PostgreSQL and distinguish missing closing data', async () => {
  const route = '/meters/100234/estimate/2026-06'
  assert.equal((await ok(route, user)).total, 36000)
  assert.equal((await ok('/meters/100237/estimate/2026-06', admin)).state, 'PARTIAL')
  const tier = await db.tariffTier.findFirstOrThrow({
    where: { tariff: { code: 'HOME' }, fromKwh: 0 },
  })
  await db.tariffTier.update({ where: { id: tier.id }, data: { price: 101 } })
  assert.equal((await ok(route, user)).total, 36200)
  const frozen = await db.invoice.findFirstOrThrow({
    where: { meterNo: '100234', cycleId: '2026-06' },
  })
  assert.equal(frozen.total, 36000)
})
test('browser session stays HttpOnly and scoped to the current role', async () => {
  const headers = { 'content-type': 'application/json', 'x-teyar-client': 'web' }
  const res = await fetch(base + '/auth/browser', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email: 'user03@teyar.test', password: process.env.SEED_PASSWORD }),
  })
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { authenticated: true })
  const cookie = res.headers.get('set-cookie')
  assert.match(cookie, /HttpOnly/)
  assert.match(cookie, /SameSite=Strict/)
  headers.cookie = cookie.split(';')[0]
  assert.equal((await fetch(base + '/meters', { headers: { cookie: headers.cookie } })).status, 401)
  const who = async () => (await (await fetch(base + '/auth/browser', { headers })).json()).user
  assert.equal((await who()).role, 'SUBSCRIBER')
  assert.equal((await fetch(base + '/users', { headers })).status, 403)
  assert.equal((await fetch(base + '/auth/logout', { headers, method: 'POST' })).status, 204)
  assert.equal(await who(), null)
})

test('subscriber controls: preferences, attachments, ownership and password change', async () => {
  const password = process.env.SEED_PASSWORD
  const token = (await login('user06')).accessToken
  const me = await ok('/account', token)
  assert.equal(me.subscriber.accountNo, 'S006')
  assert.equal(
    (
      await request('/wallet/topups', token, {
        amount: 500,
        requestId: randomUUID(),
        password: 'incorrect',
      })
    ).status,
    403,
  )
  await ok('/account/contact', token, { password, phone: '0999888777', email: me.email })
  assert.equal((await ok('/account', token)).phone, '0999888777')
  await ok('/account/meters/100239/budget', token, { amount: 1000 })
  assert.equal((await ok('/meters', token))[0].budget, 1000)
  assert.equal(
    (await request('/account/meters/100234/budget', token, { amount: 1000 })).status,
    404,
  )
  const invoice = (await ok('/invoices', token))[0]
  const data = new FormData()
  data.set('invoiceId', String(invoice.id))
  data.set('reason', 'يرجى التحقق')
  data.set('file', new Blob(['%PDF-1.4 test']), 'test.pdf')
  const res = await fetch(base + '/objections', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token },
    body: data,
  })
  assert.equal(res.status, 201)
  const ticket = await res.json()
  assert.equal(ticket.history[0].state, 'OPEN')
  const path = '/objections/' + ticket.id + '/attachment'
  assert.equal((await request(path, user)).status, 404)
  assert.equal(await (await request(path, token)).text(), '%PDF-1.4 test')
  await db.objection.update({ where: { id: ticket.id }, data: { state: 'IN_PROGRESS' } })
  assert.equal((await ok('/objections', token))[0].history.length, 2)
  await ok('/account/notifications/0/read', token, {})
  assert.ok((await ok('/notifications', token))[0].readAt)
  await ok('/account/preferences', token, { notifySupport: false, notifyFinance: false })
  await ok('/faults', token, {
    meterNo: '100239',
    category: 'خلل العداد',
    description: 'توقف العداد',
  })
  assert.equal((await ok('/notifications', token)).length, 1)
  const other = (await login('user06')).accessToken
  const sessions = await ok('/account/sessions', token)
  const id = sessions.find((x) => !x.current).id
  await ok('/account/sessions/' + id + '/revoke', token, {})
  assert.equal((await request('/account', other)).status, 401)
  await ok('/account/password', token, { password, next: randomUUID() })
  assert.equal((await request('/account', token)).status, 401)
})
