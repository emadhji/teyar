import { SubscriberController } from './subscriber.controller'
import { Controller, Get, Module } from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import type { Principal } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { Current, meterScope, profile, Roles } from '../auth/access'

@ApiBearerAuth()
@Controller()
class AccountsController {
  constructor(private db: Database) {}
  @Get('users')
  @Roles('ADMIN')
  users() {
    return this.db.user.findMany({ select: { ...profile, active: true, email: true } })
  }
  @Get('subscribers')
  subscribers(@Current() user: Principal) {
    return this.db.subscriber.findMany({
      where:
        user.role === 'ADMIN'
          ? {}
          : user.role === 'SUBSCRIBER'
            ? { id: user.id }
            : { meters: { some: meterScope(user) } },
      include: { user: { select: profile } },
    })
  }
  @Get('areas')
  areas(@Current() user: Principal) {
    return this.db.area.findMany({
      where: user.role === 'ADMIN' ? {} : { meters: { some: meterScope(user) } },
    })
  }
  @Get('notifications')
  notifications(@Current() user: Principal) {
    return this.db.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
  }
}
@Module({ controllers: [AccountsController, SubscriberController] })
export class AccountsModule {}
