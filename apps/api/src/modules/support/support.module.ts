import { Body, Controller, Get, Module, NotFoundException, Post } from '@nestjs/common'
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger'
import { IsInt, IsString, Length, Min } from 'class-validator'
import type { Principal } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { Current, meterScope, Roles } from '../auth/access'

class Fault {
  @ApiProperty() @IsString() @Length(1, 64) meterNo!: string
  @ApiProperty() @IsString() @Length(3, 1000) description!: string
}
class Objection {
  @ApiProperty() @IsInt() @Min(1) invoiceId!: number
  @ApiProperty() @IsString() @Length(3, 1000) reason!: string
}

@ApiBearerAuth()
@Controller()
class SupportController {
  constructor(private db: Database) {}
  @Get('faults')
  @Roles('ADMIN', 'SUBSCRIBER')
  faults(@Current() user: Principal) {
    return this.db.faultReport.findMany({
      where: { meter: meterScope(user) },
      orderBy: { createdAt: 'desc' },
    })
  }
  @Post('faults')
  @Roles('SUBSCRIBER')
  async report(@Current() user: Principal, @Body() body: Fault) {
    if (
      !(await this.db.meter.findFirst({ where: { number: body.meterNo, subscriberId: user.id } }))
    )
      throw new NotFoundException()
    return this.db.faultReport.create({ data: body })
  }
  @Get('objections')
  objections(@Current() user: Principal) {
    return this.db.objection.findMany({
      where: { invoice: { meter: meterScope(user) } },
      orderBy: { createdAt: 'desc' },
    })
  }
  @Post('objections')
  @Roles('SUBSCRIBER')
  async object(@Current() user: Principal, @Body() body: Objection) {
    if (
      !(await this.db.invoice.findFirst({
        where: {
          id: body.invoiceId,
          status: { in: ['ISSUED', 'PAID'] },
          meter: { subscriberId: user.id },
        },
      }))
    )
      throw new NotFoundException()
    return this.db.objection.create({ data: body })
  }
}
@Module({ controllers: [SupportController] })
export class SupportModule {}
