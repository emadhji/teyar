import { maintain, RepairInput } from './maintenance'
import { linkMeter } from '../accounts/link-meter'
import { PriceChange, changePrices } from './prices'
import {
  Body,
  Controller,
  Post,
  Get,
  Param,
  ParseIntPipe,
  ConflictException,
  BadRequestException,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { hash, truncates } from 'bcryptjs'
import type { Principal } from '@teyar/shared-types'
import { Current, Roles } from '../auth/access'
import { Database } from '../../database/database.module'
import { confirm } from '../accounts/confirm'
import { notify } from '../accounts/notify'
import { Named, Access, NewUser, Meter, Tariff, Period, FaultDecision, Settings } from './inputs'
import { drafts } from './drafts'
@Controller('admin')
@Roles('ADMIN')
export class AdminController {
  constructor(private db: Database) {}
  private async write(
    actor: Principal,
    action: string,
    run: (tx: Prisma.TransactionClient) => Promise<{ target: string; result?: object }>,
  ) {
    try {
      return await this.db.$transaction(
        async (tx) => {
          const { target, result } = await run(tx)
          await tx.auditLog.create({ data: { actorId: actor.id, action, target } })
          return result ?? { target }
        },
        { isolationLevel: 'Serializable', timeout: 15000 },
      )
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) throw new ConflictException()
      throw e
    }
  }
  @Post('tariffs/:id/prices')
  async prices(
    @Current() a: Principal,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: PriceChange,
  ) {
    await confirm(this.db, a.id, b.password)
    return this.write(a, 'CHANGE_PRICES', (tx) => changePrices(tx, id, b))
  }
  @Get('registrations')
  registrations() {
    return this.db.auditLog.count({
      where: { action: 'SELF_REGISTER', createdAt: { gte: new Date(Date.now() - 30 * 86400000) } },
    })
  }
  @Get('settings')
  @Roles('ADMIN', 'ACCOUNTANT', 'SUBSCRIBER')
  settings() {
    return this.db.settings.findUniqueOrThrow({ where: { id: 1 } })
  }
  @Post('settings')
  configure(@Current() a: Principal, @Body() data: Settings) {
    return this.write(a, 'SETTINGS', async (tx) => {
      await tx.settings.update({ where: { id: 1 }, data })
      return { target: 'settings:1' }
    })
  }
  @Post('areas')
  area(@Current() a: Principal, @Body() data: Named) {
    return this.write(a, 'CREATE_AREA', async (tx) => ({
      target: 'area:' + (await tx.area.create({ data })).id,
    }))
  }
  @Post('users')
  async create(@Current() a: Principal, @Body() b: NewUser) {
    await confirm(this.db, a.id, b.password)
    if (
      truncates(b.initial) ||
      b.initial.trim().length < 12 ||
      (b.role === 'SUBSCRIBER' && !b.accountNo.trim()) ||
      (b.role !== 'ADMIN' && !b.areaId)
    )
      throw new BadRequestException()
    const passwordHash = await hash(b.initial, 12)
    return this.write(a, 'CREATE_' + b.role, async (tx) => {
      const user = await tx.user.create({
        data: {
          email: b.email.toLowerCase(),
          name: b.name.trim(),
          passwordHash,
          role: b.role,
          areaId: b.role === 'ADMIN' ? null : b.areaId,
          subscriber:
            b.role === 'SUBSCRIBER'
              ? { create: { accountNo: b.accountNo.trim(), wallet: { create: {} } } }
              : undefined,
        },
      })
      return { target: 'user:' + user.id }
    })
  }
  @Post('access')
  async change(@Current() a: Principal, @Body() b: Access) {
    await confirm(this.db, a.id, b.password)
    if (a.id === b.id) throw new BadRequestException()
    return this.write(a, b.action.toUpperCase(), async (tx) => {
      const u = await tx.user.findUniqueOrThrow({ where: { id: b.id } })
      if (b.action === 'assign' && (u.role === 'ADMIN' || !b.areaId))
        throw new BadRequestException()
      if (
        u.role === 'ADMIN' &&
        b.action === 'disable' &&
        (await tx.user.count({ where: { role: 'ADMIN', active: true } })) <= 1
      )
        throw new ConflictException()
      await tx.user.update({
        where: { id: b.id },
        data: b.action === 'assign' ? { areaId: b.areaId } : { active: b.action === 'enable' },
      })
      await tx.session.updateMany({
        where: { userId: b.id, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      return { target: 'user:' + b.id + (b.action === 'assign' ? '/area:' + b.areaId : '') }
    })
  }
  @Post('meters')
  meter(@Current() a: Principal, @Body() data: Meter) {
    return this.write(a, 'REGISTER_METER', async (tx) => {
      await linkMeter(tx, data)
      return { target: 'meter:' + data.number }
    })
  }
  @Post('meters/:number/tariff/:id')
  assign(
    @Current() a: Principal,
    @Param('number') number: string,
    @Param('id', ParseIntPipe) tariffId: number,
  ) {
    return this.write(a, 'SET_TARIFF', async (tx) => {
      await tx.meter.update({ where: { number }, data: { tariffId } })
      return { target: 'meter:' + number + '/tariff:' + tariffId }
    })
  }
  @Post('tariffs')
  tariff(@Current() a: Principal, @Body() b: Tariff) {
    const tiers = b.tiers
      .trim()
      .split(/\s+/)
      .map((line) => {
        if (!/^\d{1,8}:\d{1,8}$/.test(line)) throw new BadRequestException()
        const [fromKwh, price] = line.split(':').map(Number)
        return { fromKwh, price }
      })
    if (
      tiers[0].fromKwh !== 0 ||
      tiers.some((t, i) => !t.price || (i > 0 && t.fromKwh <= tiers[i - 1].fromKwh))
    )
      throw new BadRequestException()
    return this.write(a, 'CREATE_TARIFF', async (tx) => ({
      target:
        'tariff:' +
        (await tx.tariff.create({ data: { code: b.code, name: b.name, tiers: { create: tiers } } }))
          .id,
    }))
  }
  @Post('cycles')
  period(@Current() a: Principal, @Body() b: Period) {
    const startsAt = new Date(b.startsAt),
      endsAt = new Date(b.endsAt),
      dueAt = new Date(b.dueAt)
    if (startsAt >= endsAt || dueAt < endsAt) throw new BadRequestException()
    return this.write(a, 'CREATE_CYCLE', async (tx) => {
      if (
        await tx.billingCycle.count({
          where: { startsAt: { lt: endsAt }, endsAt: { gt: startsAt } },
        })
      )
        throw new ConflictException()
      await tx.billingCycle.create({ data: { id: b.id, startsAt, endsAt, dueAt } })
      return { target: 'cycle:' + b.id }
    })
  }
  @Post('cycles/:id/drafts')
  generate(@Current() a: Principal, @Param('id') id: string) {
    return this.write(a, 'GENERATE_DRAFTS', async (tx) => ({
      target: 'cycle:' + id,
      result: await drafts(tx, id),
    }))
  }
  @Post('meters/:number/maintenance')
  maintenance(@Current() user: Principal, @Param('number') number: string, @Body() b: RepairInput) {
    return this.write(user, 'MAINTENANCE_' + b.action.toUpperCase(), (tx) =>
      maintain(tx, number, b),
    )
  }
  @Post('faults/:id')
  fault(@Current() a: Principal, @Param('id', ParseIntPipe) id: number, @Body() b: FaultDecision) {
    return this.write(a, 'FAULT_' + b.state, async (tx) => {
      const row = await tx.faultReport.update({
        where: { id, cause: null, state: b.state === 'IN_PROGRESS' ? 'OPEN' : 'IN_PROGRESS' },
        data: b,
        include: { assignment: true },
      })
      await notify(
        tx,
        row.assignment.subscriberId,
        'notifySupport',
        'تحديث بلاغ العطل رقم ' + id + ' · ' + b.decision,
      )
      return { target: 'fault:' + id }
    })
  }
}
