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

test('review stays hidden until separately approved by staff in scope', async () => {
  const b = await db.invoice.findFirstOrThrow({
    where: { status: 'REVIEW' },
    include: { meter: { include: { subscriber: { include: { user: true } } } } },
  })
  const staff = await db.user.findFirstOrThrow({
    where: { areaId: b.meter.areaId, role: 'ACCOUNTANT' },
  })
  const token = (await login(staff.email.split('@')[0])).accessToken
  const owner = (await login(b.meter.subscriber.user.email.split('@')[0])).accessToken
  const path = '/invoices/' + b.id
  assert.equal((await request(path + '/approve', token, {})).status, 404)
  const note = 'تم التحقق من القراءتين'
  assert.equal((await request(path + '/review', owner, { note })).status, 403)
  assert.equal((await request(path + '/review', token, { note: '  ' })).status, 400)
  await ok(path + '/review', token, { note })
  assert.equal(
    (await ok('/invoices', owner)).some((x) => x.id === b.id),
    false,
  )
  assert.equal((await ok('/invoices', token)).find((x) => x.id === b.id).reviewNote, note)
  await ok(path + '/approve', token, {})
  assert.equal((await ok('/invoices', owner)).find((x) => x.id === b.id).reviewNote, undefined)
})
test('concurrent objections refund once and preserve the original receipt', async () => {
  const password = process.env.SEED_PASSWORD
  const user = (await login('user05')).accessToken
  const bill = (await ok('/invoices', user))[0]
  await ok('/wallet/topups', user, { amount: bill.total, requestId: randomUUID(), password })
  const payment = await ok('/invoices/' + bill.id + '/pay', user, { password })
  const open = () => ok('/objections', user, { invoiceId: bill.id, reason: 'طلب مراجعة المبلغ' })
  const pair = await Promise.all([open(), open()])
  const paths = pair.map((t) => '/objections/' + t.id)
  const other = (await login('accountant2')).accessToken
  const body = { action: 'REFUND', reason: 'تأكيد الاسترداد', password }
  assert.equal((await request(paths[0] + '/start', other, {})).status, 404)
  assert.equal((await request(paths[0] + '/start', user, {})).status, 403)
  assert.equal((await request(paths[0] + '/decide', accountant, body)).status, 404)
  for (const path of paths) await ok(path + '/start', accountant, {})
  assert.equal((await request(paths[0] + '/decide', other, body)).status, 404)
  assert.equal(
    (await request(paths[0] + '/decide', accountant, { ...body, password: 'incorrect' })).status,
    403,
  )
  const before = await ok('/wallet', user)
  const results = await Promise.all(paths.map((p) => request(p + '/decide', accountant, body)))
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409])
  const after = await ok('/wallet', user)
  assert.equal(after.balance, before.balance + bill.total)
  assert.equal(after.entries[0].refund.payment.invoiceId, bill.id)
  assert.equal(after.entries.length, before.entries.length + 1)
  const paid = (await ok('/invoices', user)).find((b) => b.id === bill.id)
  assert.equal(paid.payment.receipt, payment.receipt)
  assert.equal(paid.payment.refund.entryId, after.entries[0].id)
  const done = results.findIndex((r) => r.ok)
  assert.equal((await request(paths[done] + '/decide', accountant, body)).status, 404)
  await ok(paths[1 - done] + '/decide', accountant, { ...body, action: 'REJECT' })
  const tickets = await ok('/objections', user)
  assert.equal(tickets.find((t) => t.id === pair[done].id).history.length, 3)
  assert.equal(tickets.find((t) => t.id === pair[1 - done].id).state, 'REJECTED')
  const unpaid = (await ok('/invoices', user)).find((b) => !b.payment)
  const ticket = await ok('/objections', user, { invoiceId: unpaid.id, reason: 'مراجعة القراءة' })
  const path = '/objections/' + ticket.id
  await ok(path + '/start', accountant, {})
  assert.equal((await request(path + '/decide', accountant, body)).status, 409)
  await ok(path + '/decide', accountant, { ...body, action: 'RESOLVE' })
  assert.equal((await ok('/wallet', user)).balance, after.balance)
})
test('admin access, assignment and session invalidation', async () => {
  const password = process.env.SEED_PASSWORD
  assert.equal((await request('/admin/areas', accountant, { name: 'منطقة' })).status, 403)
  await ok('/admin/areas', admin, { name: 'منطقة جديدة' })
  const areaId = (await ok('/areas', admin)).find((a) => a.name === 'منطقة جديدة').id
  const id = (await ok('/auth/me', admin)).id
  assert.equal(
    (await request('/admin/access', admin, { password, id, areaId, action: 'disable' })).status,
    400,
  )
  const staff = (await ok('/users', admin)).find((u) => u.email === 'accountant@teyar.test')
  await ok('/admin/access', admin, { password, id: staff.id, areaId, action: 'assign' })
  assert.equal((await request('/auth/me', accountant)).status, 401)
  await ok('/admin/users', admin, {
    password,
    initial: password,
    role: 'SUBSCRIBER',
    name: 'مشترك جديد',
    email: 'added@teyar.test',
    accountNo: 'ADDED',
    areaId,
  })
  const token = (await login('added')).accessToken
  assert.equal((await ok('/wallet', token)).balance, 0)
  const subscriberId = (await ok('/auth/me', token)).id
  assert.ok(
    (await ok('/subscribers', (await login('accountant')).accessToken)).some(
      (s) => s.id === subscriberId,
    ),
  )
  await ok('/admin/meters', admin, {
    number: '909090',
    subscriberId,
    areaId,
    tariffId: (await ok('/tariffs', admin))[0].id,
  })
  assert.equal((await ok('/meters', token))[0].state, 'OFFLINE')
  await ok('/admin/access', admin, { password, id: subscriberId, areaId: 0, action: 'disable' })
  assert.equal((await request('/wallet', token)).status, 401)
})
test('admin tariff snapshots, periods, settings and fault decisions', async () => {
  const tariff = { name: 'اشتراك جديد', code: 'NEW', tiers: '0:120 300:250' }
  assert.equal((await request('/admin/tariffs', admin, { ...tariff, tiers: '1:10' })).status, 400)
  await ok('/admin/tariffs', admin, tariff)
  const id = (await ok('/tariffs', admin)).find((t) => t.code === 'NEW').id
  const before = await ok('/invoices', user)
  await ok('/admin/meters/100234/tariff/' + id, admin, {})
  assert.deepEqual(await ok('/invoices', user), before)
  const cycle = { id: '2026-08', startsAt: '2026-07-01', endsAt: '2026-09-01', dueAt: '2026-09-15' }
  await ok('/admin/cycles', admin, cycle)
  assert.equal((await request('/admin/cycles', admin, { ...cycle, id: '2026-09' })).status, 409)
  assert.equal((await ok('/admin/cycles/2026-08/drafts', admin, {})).created, 0)
  const setting = { reviewPercent: 65, notice: 'إعلان تجريبي' }
  await ok('/admin/settings', admin, setting)
  assert.equal((await ok('/admin/settings', user)).reviewPercent, 65)
  const ticket = await ok('/faults', user, { meterNo: '100234', description: 'توقف العداد' })
  const path = '/admin/faults/' + ticket.id
  const decision = 'تم الإصلاح'
  await ok(path, admin, { state: 'IN_PROGRESS', decision: 'جار التحقق' })
  await ok(path, admin, { state: 'RESOLVED', decision })
  assert.equal((await ok('/faults', user)).find((t) => t.id === ticket.id).history.length, 3)
  assert.equal((await request(path, admin, { state: 'RESOLVED', decision })).status, 409)
})
test('admin generates drafts once from complete boundary readings only', async () => {
  const cycle = { id: '2026-10', startsAt: '2026-09-01', endsAt: '2026-11-01', dueAt: '2026-11-15' }
  await ok('/admin/cycles', admin, cycle)
  await db.reading.createMany({
    data: [
      { meterNo: '100234', measuredAt: new Date(cycle.startsAt), kwh: 8000 },
      { meterNo: '100234', measuredAt: new Date(cycle.endsAt), kwh: 9000 },
    ],
  })
  const path = '/admin/cycles/' + cycle.id + '/drafts'
  assert.equal((await ok(path, admin, {})).created, 1)
  assert.equal((await ok(path, admin, {})).created, 0)
  const bill = await db.invoice.findFirstOrThrow({ where: { cycleId: cycle.id } })
  assert.equal(bill.status, 'REVIEW')
  assert.equal(bill.total, 211000)
})
test('admin reprices all linked meters once, preserves every invoice and rejects stale previews', async () => {
  const tariff = (await ok('/tariffs', admin)).find((t) => t.code === 'HOME')
  const previous = tariff.tiers.map((t) => t.price)
  const meters = (await ok('/meters', admin))
    .filter((m) => m.tariffId === tariff.id)
    .map((m) => m.number)
  const body = {
    password: process.env.SEED_PASSWORD,
    previous,
    meters,
    prices: previous.map((p) => p + 10),
  }
  const path = '/admin/tariffs/' + tariff.id + '/prices'
  const before = await ok('/invoices', admin)
  assert.equal((await request(path, user, body)).status, 403)
  assert.equal((await request(path, admin, { ...body, password: 'wrong' })).status, 403)
  assert.equal((await request(path, admin, { ...body, meters: [] })).status, 409)
  assert.equal((await request(path, admin, { ...body, prices: [0] })).status, 400)
  assert.equal((await ok(path, admin, body)).count, meters.length)
  assert.equal((await request(path, admin, body)).status, 409)
  assert.deepEqual(await ok('/invoices', admin), before)
  for (const meter of (await ok('/meters', admin)).filter((m) => meters.includes(m.number)))
    assert.deepEqual(
      meter.tariff.tiers.map((t) => t.price),
      body.prices,
    )
})
test('registration, area before linking, rejection, retry, concurrent approval and no synthetic readings', async () => {
  const areaId = (await ok('/auth/areas')).find((a) => a.name === 'الشهباء').id
  const regional = (await login('accountant2')).accessToken
  const other = (await login('accountant4')).accessToken
  const input = {
    email: 'self@teyar.test',
    name: 'مشترك ذاتي',
    phone: '0999111222',
    password: process.env.SEED_PASSWORD,
    areaId,
  }
  assert.equal((await request('/auth/register', null, { ...input, role: 'ADMIN' })).status, 400)
  await ok('/auth/register', null, input)
  assert.equal((await request('/auth/register', null, input)).status, 409)
  const token = (await login('self')).accessToken
  const me = await ok('/auth/me', token)
  assert.equal(me.role, 'SUBSCRIBER')
  assert.equal(me.areaId, areaId)
  assert.equal((await ok('/wallet', token)).balance, 0)
  assert.equal((await ok('/meters', token)).length, 0)
  for (const viewer of [admin, regional])
    assert.equal(
      (await ok('/subscribers', viewer)).find((s) => s.id === me.id).user.area.name,
      'الشهباء',
    )
  assert.equal((await request('/customers/' + me.id, other)).status, 404)
  assert.equal((await request('/customers/' + me.id, user)).status, 404)
  const url = '/meter-links',
    body = { meterNo: '012345' }
  assert.equal((await request(url, token, { meterNo: '1234' })).status, 400)
  assert.equal((await request(url, token, { meterNo: '100234' })).status, 409)
  const first = await ok(url, token, body)
  assert.equal((await request(url, user, body)).status, 409)
  assert.equal((await request(url, regional)).status, 403)
  assert.equal((await ok(url, user)).length, 0)
  const verdict = { areaId, tariffId: (await ok('/tariffs', admin))[0].id }
  assert.equal((await request(url + '/' + first.id + '/approve', token, verdict)).status, 403)
  await ok(url + '/' + first.id + '/reject', admin, { reason: 'يرجى تصحيح الرقم' })
  const next = await ok(url, token, body)
  const approve = () => request(url + '/' + next.id + '/approve', admin, verdict)
  assert.deepEqual(
    (await Promise.all([approve(), approve()])).map((r) => r.status).sort(),
    [201, 409],
  )
  assert.equal((await ok('/meters', token))[0].readings.length, 0)
  assert.equal((await ok('/invoices', token)).length, 0)
  assert.equal((await ok('/notifications', token)).length, 2)
  assert.equal((await ok(url, token))[0].state, 'APPROVED')
  assert.ok((await ok('/notifications', admin)).some((n) => n.message.includes('012345')))
})
test('statement traces wallet payments and refunds without exposing another area', async () => {
  const account = await db.user.findUniqueOrThrow({ where: { email: 'user05@teyar.test' } })
  const path = '/customers/' + account.id
  const personal = await ok(path, (await login('user05')).accessToken)
  assert.ok(personal.entries.some((e) => e.source === 'بوابة الشحن التجريبية'))
  const paid = personal.entries.find((e) => e.kind === 'PAYMENT')
  const refund = personal.entries.find((e) => e.kind === 'REFUND')
  assert.ok(paid.receipt)
  assert.equal(refund.receipt, paid.receipt)
  assert.equal(paid.meter, '100238')
  assert.equal((await request(path, (await login('accountant2')).accessToken)).status, 404)
  const staff = await db.user.findUniqueOrThrow({ where: { email: 'accountant@teyar.test' } })
  await db.user.update({ where: { id: staff.id }, data: { areaId: account.areaId } })
  const scoped = await ok(path, (await login('accountant')).accessToken)
  assert.equal(scoped.wallet, undefined)
  assert.deepEqual(
    scoped.entries.map((e) => e.kind),
    ['REFUND', 'PAYMENT'],
  )
})
test('outage lifecycle separates maintenance from connectivity and never synthesizes readings', async () => {
  const meterNo = '100237',
    url = '/admin/meters/' + meterNo + '/maintenance'
  const token = (await login('user04')).accessToken
  const count = async () =>
    Promise.all([
      db.reading.count({ where: { meterNo } }),
      db.invoice.count({ where: { meterNo } }),
    ])
  const before = await count()
  const start = { action: 'start', note: 'عطل في وحدة الاتصال', faultId: 0 }
  assert.equal((await request(url, token, start)).status, 403)
  assert.equal((await request('/admin/meters/012345/maintenance', admin, start)).status, 409)
  await ok(url, admin, start)
  const report = (await ok('/faults', token)).find((f) => f.cause === start.note)
  assert.equal(report.state, 'IN_PROGRESS')
  assert.equal(report.outageAt, null)
  const faultId = report.id
  assert.equal(
    (
      await request('/admin/faults/' + faultId, admin, {
        state: 'RESOLVED',
        decision: 'تم الإصلاح',
      })
    ).status,
    409,
  )
  const restore = { action: 'restore', faultId, note: '' }
  assert.equal((await request(url, admin, restore)).status, 409)
  await ok(url, admin, { action: 'result', note: 'استبدال الوحدة', faultId })
  const current = async () => (await ok('/meters', token))[0]
  assert.equal((await current()).state, 'OFFLINE')
  assert.deepEqual(
    (await Promise.all([request(url, admin, restore), request(url, admin, restore)]))
      .map((r) => r.status)
      .sort(),
    [201, 409],
  )
  assert.equal((await current()).state, 'ONLINE')
  assert.ok((await current()).faults[0].restoredAt)
  assert.ok((await ok('/notifications', token)).some((n) => n.message.includes('استعادة الاتصال')))
  await ok(url, admin, { ...start, action: 'record' })
  const next = (await current()).faults[0]
  assert.ok(next.outageAt)
  await ok(url, admin, { ...start, faultId: next.id })
  assert.equal((await current()).faults.length, 2)
  assert.deepEqual(await count(), before)
})
test('paid assignment can be released and reassigned without transferring history', async () => {
  const password = process.env.SEED_PASSWORD
  const old = (await login('user02')).accessToken,
    next = (await login('user03')).accessToken
  const [meter] = await ok('/meters', old)
  const meterNo = meter.number,
    url = '/assignments/' + meter.assignments[0].id + '/unlink'
  const body = { password, reason: 'تغيير العنوان' }
  assert.equal((await request(url, old, body)).status, 409)
  assert.equal((await request(url, next, body)).status, 404)
  const draft = await db.invoice.findFirst({ where: { meterNo, status: 'DRAFT' } })
  if (draft) await ok('/invoices/' + draft.id + '/approve', admin, {})
  const bills = await ok('/invoices', old)
  const reminder = '/invoices/' + bills[0].id + '/remind'
  await ok(reminder, admin, {})
  assert.equal((await request(reminder, admin, {})).status, 409)
  assert.equal((await request(reminder, old, {})).status, 403)
  await ok('/wallet/topups', old, {
    amount: 900000,
    requestId: randomUUID(),
    password,
    method: 'card',
  })
  for (const bill of bills) await ok('/invoices/' + bill.id + '/pay', old, { password })
  const balance = (await ok('/wallet', old)).balance
  await ok('/faults', old, { meterNo, description: 'بلاغ الحساب السابق' })
  const first = await ok(url, old, body)
  assert.equal((await request(url, old, body)).status, 409)
  await ok('/unlinks/' + first.id, admin, { state: 'REJECTED', decision: 'مراجعة البيانات' })
  const row = await ok(url, old, body)
  const approve = () => request('/unlinks/' + row.id, admin, { state: 'APPROVED', decision: '' })
  assert.deepEqual(
    (await Promise.all([approve(), approve()])).map((r) => r.status).sort(),
    [201, 409],
  )
  assert.equal((await ok('/meters', old)).length, 0)
  const link = await ok('/meter-links', next, { meterNo })
  await ok('/meter-links/' + link.id + '/approve', admin, {
    areaId: meter.areaId,
    tariffId: meter.tariffId,
  })
  assert.equal((await ok('/meters', next)).find((m) => m.number === meterNo).readings.length, 0)
  assert.equal((await ok('/meters/' + meterNo + '/readings', next)).length, 0)
  assert.equal(
    (await ok('/invoices', next)).some((i) => i.meterNo === meterNo),
    false,
  )
  assert.equal((await ok('/payments', next)).length, 0)
  assert.equal(
    (await ok('/faults', next)).some((f) => f.meterNo === meterNo),
    false,
  )
  assert.equal((await ok('/invoices', old)).length, bills.length)
  assert.equal((await ok('/payments', old)).length, bills.length)
  assert.equal((await ok('/wallet', old)).balance, balance)
  const profile = await ok('/customers/' + (await ok('/auth/me', old)).id, old)
  assert.ok(profile.assignments.some((a) => a.meterNo === meterNo && a.endedAt))
  assert.equal(profile.meters.length, 0)
  await db.reading.create({ data: { meterNo, measuredAt: new Date(), kwh: 12345 } })
  assert.equal((await ok('/meters/' + meterNo + '/readings', old)).length, 0)
  assert.equal((await ok('/meters/' + meterNo + '/readings', next)).length, 1)
})
