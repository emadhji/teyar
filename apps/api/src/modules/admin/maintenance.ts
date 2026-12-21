import { BadRequestException, ConflictException } from '@nestjs/common'
import { IsIn, IsInt, Length, Min } from 'class-validator'
import type { Prisma } from '@prisma/client'
import { notify } from '../accounts/notify'

export class RepairInput {
  @IsIn(['record', 'start', 'result', 'restore']) action!: 'record' | 'start' | 'result' | 'restore'
  @IsInt() @Min(0) faultId!: number
  @Length(0, 500) note!: string
}

export async function maintain(tx: Prisma.TransactionClient, meterNo: string, b: RepairInput) {
  const meter = await tx.meter.findUniqueOrThrow({
    where: { number: meterNo },
    include: { readings: { where: { assignment: { endedAt: null } }, take: 1 } },
  })
  const active = await tx.faultReport.findFirst({
    where: { meterNo, cause: { not: null }, restoredAt: null },
  })
  const note = b.note.trim(),
    now = new Date()
  if (!meter.subscriberId || !meter.readings.length) throw new ConflictException()
  if (b.action !== 'restore' && note.length < 3) throw new BadRequestException()
  let id = b.faultId,
    decision: string
  if (b.action === 'record' || b.action === 'start') {
    const record = b.action === 'record'
    if (
      record !== (meter.state === 'ONLINE') ||
      (active && (record || active.id !== id || active.repairStartedAt))
    )
      throw new ConflictException()
    decision = (record ? 'تسجيل انقطاع الاتصال · ' : 'بدء المعالجة · ') + note
    const data = {
      cause: note,
      decision,
      ...(record ? { outageAt: now } : { repairStartedAt: now, state: 'IN_PROGRESS' as const }),
    }
    if (id)
      await tx.faultReport.update({
        where: {
          id,
          meterNo,
          assignment: { endedAt: null },
          state: { in: record ? ['OPEN'] : ['OPEN', 'IN_PROGRESS'] },
          restoredAt: null,
        },
        data,
      })
    else
      id = (
        await tx.faultReport.create({
          data: {
            ...data,
            meterNo,
            category: 'انقطاع الاتصال',
            description: 'انقطاع اتصال العداد بشبكة البيانات',
          },
        })
      ).id
    if (record)
      await tx.meter.update({
        where: { number: meterNo, state: 'ONLINE' },
        data: { state: 'OFFLINE' },
      })
  } else {
    if (!active?.repairStartedAt || active.id !== id || meter.state !== 'OFFLINE')
      throw new ConflictException()
    if (b.action === 'result') {
      if (active.repairResult) throw new ConflictException()
      decision = 'نتيجة الصيانة · ' + note
      await tx.faultReport.update({
        where: { id, repairResult: null },
        data: { decision, repairResult: note },
      })
    } else {
      if (!active.repairResult) throw new ConflictException()
      decision = 'تم تأكيد استعادة الاتصال'
      await tx.meter.update({
        where: { number: meterNo, state: 'OFFLINE' },
        data: { state: 'ONLINE' },
      })
      await tx.faultReport.update({
        where: { id, restoredAt: null },
        data: { decision, state: 'RESOLVED', restoredAt: now },
      })
    }
  }
  await notify(tx, meter.subscriberId, 'notifySupport', 'عداد ' + meterNo + ' · ' + decision)
  return { target: 'meter:' + meterNo + '/fault:' + id }
}
