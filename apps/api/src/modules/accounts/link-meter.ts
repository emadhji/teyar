import { ConflictException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'

type Assignment = { number: string; subscriberId: number; areaId: number; tariffId: number }

// Both direct registration and approved requests use the caller's transaction.
export async function linkMeter(tx: Prisma.TransactionClient, assignment: Assignment) {
  const { subscriberId, areaId, number } = assignment
  if (await tx.meterLinkRequest.count({ where: { meterNo: number, state: 'PENDING' } }))
    throw new ConflictException()
  if (!(await tx.subscriber.count({ where: { id: subscriberId, user: { active: true } } })))
    throw new ConflictException()
  await tx.meter.create({ data: { ...assignment, state: 'OFFLINE' } })
  await tx.user.updateMany({ where: { id: subscriberId, areaId: null }, data: { areaId } })
}
