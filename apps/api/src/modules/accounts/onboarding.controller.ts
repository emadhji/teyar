import { linkMeter } from '../accounts/link-meter'
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common'
import { IsEmail, IsInt, Length, Matches, Min } from 'class-validator'
import { Prisma } from '@prisma/client'
import { hash, truncates } from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import type { Principal } from '@teyar/shared-types'
import { Current, Public, Roles } from '../auth/access'
import { Database } from '../../database/database.module'
import { Named } from '../admin/inputs'
class Registration extends Named {
  @IsEmail() email!: string
  @Matches(/^\+?[0-9]{7,15}$/) phone!: string
  @Length(12, 72) password!: string
  @IsInt() @Min(1) areaId!: number
}
class LinkInput {
  @Matches(/^[0-9]{6}$/) meterNo!: string
}
class Approval {
  @IsInt() @Min(1) areaId!: number
  @IsInt() @Min(1) tariffId!: number
}
class Rejection {
  @Length(3, 500) reason!: string
}
@Controller()
export class OnboardingController {
  constructor(private db: Database) {}
  private async write<T>(run: (tx: Prisma.TransactionClient) => Promise<T>) {
    try {
      return await this.db.$transaction(run, { isolationLevel: 'Serializable' })
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        ['P2002', 'P2034', 'P2003'].includes(e.code)
      )
        throw new ConflictException()
      throw e
    }
  }
  @Public()
  @Get('auth/areas')
  areas() {
    return this.db.area.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
  }
  @Public()
  @Post('auth/register')
  async register(@Body() b: Registration) {
    if (truncates(b.password) || b.password.trim().length < 12) throw new BadRequestException()
    const passwordHash = await hash(b.password, 12)
    return this.write(async (tx) => {
      if (!(await tx.area.count({ where: { id: b.areaId } }))) throw new BadRequestException()
      const user = await tx.user.create({
        data: {
          role: 'SUBSCRIBER',
          name: b.name,
          email: b.email.toLowerCase(),
          phone: b.phone,
          areaId: b.areaId,
          passwordHash,
          subscriber: {
            create: {
              accountNo: 'T-' + randomUUID().slice(0, 13).toUpperCase(),
              wallet: { create: {} },
            },
          },
        },
        select: { id: true },
      })
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'SELF_REGISTER',
          target: 'user:' + user.id + '/area:' + b.areaId,
        },
      })
      return { registered: true }
    })
  }
  @Roles('SUBSCRIBER', 'ADMIN')
  @Get('meter-links')
  list(@Current() user: Principal) {
    return this.db.meterLinkRequest.findMany({
      where: user.role === 'ADMIN' ? {} : { subscriberId: user.id },
      orderBy: { id: 'desc' },
      include: {
        subscriber:
          user.role === 'ADMIN'
            ? {
                select: {
                  accountNo: true,
                  user: {
                    select: {
                      name: true,
                      email: true,
                      phone: true,
                      areaId: true,
                      area: { select: { name: true } },
                    },
                  },
                },
              }
            : false,
      },
    })
  }
  @Roles('SUBSCRIBER')
  @Post('meter-links')
  request(@Current() user: Principal, @Body() b: LinkInput) {
    return this.write(async (tx) => {
      if (await tx.meter.count({ where: { number: b.meterNo, subscriberId: { not: null } } }))
        throw new ConflictException()
      const row = await tx.meterLinkRequest.create({
        data: { meterNo: b.meterNo, subscriberId: user.id },
      })
      const admins = await tx.user.findMany({
        where: { role: 'ADMIN', active: true },
        select: { id: true },
      })
      await tx.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          message: 'طلب ربط جديد رقم ' + row.id + ' للعداد ' + row.meterNo,
        })),
      })
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'REQUEST_LINK', target: 'link:' + row.id },
      })
      return row
    })
  }
  @Roles('ADMIN')
  @Post('meter-links/:id/approve')
  approve(@Current() user: Principal, @Param('id', ParseIntPipe) id: number, @Body() b: Approval) {
    return this.decide(user, id, b)
  }
  @Roles('ADMIN')
  @Post('meter-links/:id/reject')
  reject(@Current() user: Principal, @Param('id', ParseIntPipe) id: number, @Body() b: Rejection) {
    if (b.reason.trim().length < 3) throw new BadRequestException()
    return this.decide(user, id, null, b.reason.trim())
  }
  private decide(user: Principal, id: number, approval: Approval | null, reason?: string) {
    return this.write(async (tx) => {
      const [row] = await tx.meterLinkRequest.updateManyAndReturn({
        where: { id, state: 'PENDING' },
        data: {
          state: approval ? 'APPROVED' : 'REJECTED',
          reason,
          reviewerId: user.id,
          decidedAt: new Date(),
        },
      })
      if (!row) throw new ConflictException()
      const { subscriberId, meterNo } = row
      if (approval) {
        await linkMeter(tx, { number: meterNo, subscriberId, ...approval })
      }
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: approval ? 'APPROVE_LINK' : 'REJECT_LINK',
          target: 'link:' + id + '/meter:' + meterNo,
        },
      })
      await tx.notification.create({
        data: {
          userId: subscriberId,
          message: approval
            ? 'تمت الموافقة وربط العداد ' + meterNo + ' · بانتظار أول قراءة إلكترونية'
            : 'رُفض طلب ربط العداد ' + meterNo + ' · ' + reason,
        },
      })
      return row
    })
  }
}
