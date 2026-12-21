import { DecisionsController } from './decisions.controller'
import {
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Post,
  Param,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  ParseIntPipe,
  StreamableFile,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger'
import { IsInt, IsString, Length, Min, IsIn, ValidateIf } from 'class-validator'
import { Type, Transform } from 'class-transformer'
import type { Principal } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { Current, historyScope, Roles } from '../auth/access'
import { notify } from '../accounts/notify'

class Fault {
  @ApiProperty() @IsString() @Length(1, 64) meterNo!: string
  @ValidateIf((_, v) => v !== undefined)
  @IsIn(['انقطاع الكهرباء', 'خلل العداد', 'تذبذب الجهد', 'أخرى'])
  category?: string
  @ApiProperty()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Length(3, 1000)
  description!: string
}
class Objection {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) invoiceId!: number
  @ApiProperty()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Length(3, 1000)
  reason!: string
}

function attachment(file: { buffer: Buffer }) {
  const content = file.buffer
  const signature = content.subarray(0, 8).toString('hex')
  const extension = signature.startsWith('255044462d')
    ? 'pdf'
    : signature.startsWith('ffd8ff')
      ? 'jpg'
      : signature === '89504e470d0a1a0a'
        ? 'png'
        : null
  if (!extension) throw new BadRequestException('Unsupported attachment')
  return { create: { content: new Uint8Array(content), extension } }
}

@ApiBearerAuth()
@Controller()
class SupportController {
  constructor(private db: Database) {}
  @Get('faults')
  @Roles('ADMIN', 'SUBSCRIBER')
  faults(@Current() user: Principal) {
    return this.db.faultReport.findMany({
      where: historyScope(user),
      orderBy: { createdAt: 'desc' },
    })
  }
  @Post('faults')
  @Roles('SUBSCRIBER')
  report(@Current() user: Principal, @Body() body: Fault) {
    return this.db.$transaction(async (tx) => {
      if (!(await tx.meter.findFirst({ where: { number: body.meterNo, subscriberId: user.id } })))
        throw new NotFoundException()
      const row = await tx.faultReport.create({ data: body, include: { assignment: true } })
      if (row.assignment.subscriberId !== user.id) throw new NotFoundException()
      await notify(tx, user.id, 'notifySupport', 'تم استلام بلاغ العطل رقم ' + row.id)
      return row
    })
  }
  @Get('objections')
  objections(@Current() user: Principal) {
    return this.db.objection.findMany({
      where: { invoice: historyScope(user) },
      include: { attachment: { select: { extension: true } } },
      orderBy: { createdAt: 'desc' },
    })
  }
  @Get('objections/:id/attachment')
  async download(@Current() user: Principal, @Param('id', ParseIntPipe) objectionId: number) {
    const file = await this.db.attachment.findFirst({
      where: { objectionId, objection: { invoice: historyScope(user) } },
    })
    if (!file) throw new NotFoundException()
    return new StreamableFile(file.content, {
      type: 'application/octet-stream',
      disposition: 'attachment; filename="objection-' + objectionId + '.' + file.extension + '"',
    })
  }
  @Post('objections')
  @Roles('SUBSCRIBER')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 2 } }),
  )
  object(
    @Current() user: Principal,
    @Body() body: Objection,
    @UploadedFile() file?: { buffer: Buffer },
  ) {
    return this.db.$transaction(async (tx) => {
      if (
        !(await tx.invoice.findFirst({
          where: {
            id: body.invoiceId,
            status: { in: ['ISSUED', 'PAID'] },
            assignment: { subscriberId: user.id },
          },
        }))
      )
        throw new NotFoundException()
      const row = await tx.objection.create({
        data: { ...body, attachment: file ? attachment(file) : undefined },
      })
      await notify(tx, user.id, 'notifySupport', 'تم استلام الاعتراض رقم ' + row.id)
      return row
    })
  }
}
@Module({ controllers: [SupportController, DecisionsController] })
export class SupportModule {}
