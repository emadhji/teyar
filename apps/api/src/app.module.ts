import { DemoReadings } from './integrations/demo-readings'
import { AdminController } from './modules/admin/admin.controller'
import { Controller, Get, Module } from '@nestjs/common'
import type { Health } from '@teyar/shared-types'
import { Database, DatabaseModule } from './database/database.module'
import { Public } from './modules/auth/access'
import { AuthModule } from './modules/auth/auth.module'
import { BillingModule } from './modules/billing/billing.module'
import { AccountsModule } from './modules/accounts/accounts.module'
import { FinanceModule } from './modules/finance/finance.module'
import { MetersModule } from './modules/meters/meters.module'
import { SupportModule } from './modules/support/support.module'
import { ReportsModule } from './modules/reports/reports.module'

@Controller()
class HealthController {
  constructor(private db: Database) {}
  @Public()
  @Get('health')
  async health(): Promise<Health> {
    await this.db.billingCycle.count()
    return { database: 'connected' }
  }
}

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    AccountsModule,
    MetersModule,
    BillingModule,
    FinanceModule,
    SupportModule,
    ReportsModule,
  ],
  providers: [DemoReadings],
  controllers: [HealthController, AdminController],
})
export class AppModule {}
