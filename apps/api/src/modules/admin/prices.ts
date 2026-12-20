import { ArrayNotEmpty, IsArray, IsInt, IsString, Max, Min } from 'class-validator'
import { BadRequestException, ConflictException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { Confirmation } from '../accounts/confirm'
export class PriceChange extends Confirmation {
  @IsArray() @ArrayNotEmpty() @IsInt({ each: true }) previous!: number[]
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(99999999, { each: true })
  prices!: number[]
  @IsArray() @IsString({ each: true }) meters!: string[]
}
export async function changePrices(tx: Prisma.TransactionClient, id: number, b: PriceChange) {
  const t = await tx.tariff.findUniqueOrThrow({
    where: { id },
    include: { tiers: { orderBy: { fromKwh: 'asc' } }, meters: { select: { number: true } } },
  })
  const current = t.tiers.map((row) => row.price)
  const meters = t.meters.map((m) => m.number).sort()
  if (
    JSON.stringify(current) !== JSON.stringify(b.previous) ||
    JSON.stringify(meters) !== JSON.stringify([...b.meters].sort())
  )
    throw new ConflictException()
  if (current.length !== b.prices.length || current.every((p, i) => p === b.prices[i]))
    throw new BadRequestException()
  for (const [i, tier] of t.tiers.entries()) {
    if (tier.price !== b.prices[i])
      await tx.tariffTier.update({ where: { id: tier.id }, data: { price: b.prices[i] } })
  }
  return {
    target:
      'tariff:' +
      id +
      ' ' +
      current.join('/') +
      ' → ' +
      b.prices.join('/') +
      ' (' +
      meters.length +
      ')',
    result: { count: meters.length },
  }
}
