import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common'
import { IsBoolean, IsEmail, IsString, Length, Matches, IsInt, Min, Max } from 'class-validator'
import { hash, truncates } from 'bcryptjs'
import { Prisma } from '@prisma/client'
import type { Principal } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { Current, CurrentSession, Roles } from '../auth/access'
import { confirm, Confirmation } from './confirm'

class Contact extends Confirmation {
  @IsEmail() @Length(3, 254) email!: string
  @Matches(/^(?:\+?[0-9]{7,15})?$/) phone!: string
}
class Preferences {
  @IsBoolean() notifyFinance!: boolean
  @IsBoolean() notifySupport!: boolean
}
class Password extends Confirmation {
  @IsString() @Length(12, 72) next!: string
}
class Budget {
  @IsInt() @Min(0) @Max(1000000000) amount!: number
}

@Controller('account')
@Roles('SUBSCRIBER')
export class SubscriberController {
  constructor(private db: Database) {}
  @Get()
  details(@Current() user: Principal) {
    return this.db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        name: true,
        email: true,
        phone: true,
        notifyFinance: true,
        notifySupport: true,
        subscriber: { select: { accountNo: true } },
      },
    })
  }
  @Post('contact')
  async contact(@Current() user: Principal, @Body() body: Contact) {
    const passwordHash = await confirm(this.db, user.id, body.password)
    try {
      return await this.db.$transaction(async (tx) => {
        const update = await tx.user.updateMany({
          where: { id: user.id, passwordHash },
          data: { phone: body.phone || null, email: body.email.toLowerCase() },
        })
        if (!update.count) throw new ConflictException()
        await tx.auditLog.create({
          data: { actorId: user.id, action: 'UPDATE_CONTACT', target: 'account' },
        })
        return update
      })
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')
        throw new ConflictException('Email already used')
      throw e
    }
  }
  @Post('preferences')
  preferences(@Current() user: Principal, @Body() body: Preferences) {
    return this.db.user.update({
      where: { id: user.id },
      data: body,
      select: { notifyFinance: true, notifySupport: true },
    })
  }
  @Post('password')
  async password(@Current() user: Principal, @Body() body: Password) {
    const previous = await confirm(this.db, user.id, body.password)
    if (body.next === body.password || truncates(body.next) || !body.next.trim())
      throw new BadRequestException()
    const passwordHash = await hash(body.next, 12)
    await this.db.$transaction(async (tx) => {
      const update = await tx.user.updateMany({
        where: { id: user.id, passwordHash: previous },
        data: { passwordHash },
      })
      if (!update.count) throw new ConflictException()
      await tx.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'PASSWORD_CHANGED', target: 'account' },
      })
    })
    return { changed: true }
  }
  @Get('sessions')
  async sessions(@Current() user: Principal, @CurrentSession() current: string) {
    const rows = await this.db.session.findMany({
      where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, createdAt: true, expiresAt: true },
      orderBy: { expiresAt: 'desc' },
    })
    return rows.map((row) => ({ ...row, current: row.id === current }))
  }
  @Post('sessions/:id/revoke')
  async revoke(
    @Current() user: Principal,
    @CurrentSession() current: string,
    @Param('id') id: string,
  ) {
    if (current === id) throw new BadRequestException()
    const result = await this.db.session.updateMany({
      where: { id, userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    })
    if (!result.count) throw new NotFoundException()
    return result
  }
  @Post('notifications/:id/read')
  read(@Current() user: Principal, @Param('id', ParseIntPipe) id: number) {
    return this.db.notification.updateMany({
      where: { userId: user.id, readAt: null, ...(id === 0 ? {} : { id }) },
      data: { readAt: new Date() },
    })
  }
  @Post('meters/:number/budget')
  async budget(@Current() user: Principal, @Param('number') number: string, @Body() body: Budget) {
    const result = await this.db.meter.updateMany({
      where: { number, subscriberId: user.id },
      data: { budget: body.amount || null },
    })
    if (!result.count) throw new NotFoundException()
    return result
  }
}
