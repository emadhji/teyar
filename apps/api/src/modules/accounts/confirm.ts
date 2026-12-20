import { ForbiddenException } from '@nestjs/common'
import { compare, truncates } from 'bcryptjs'
import { IsString, Length } from 'class-validator'
import { ApiProperty } from '@nestjs/swagger'
import type { Database } from '../../database/database.module'

export class Confirmation {
  @ApiProperty() @IsString() @Length(1, 72) password!: string
}
export async function confirm(db: Database, id: number, password: string) {
  const account = await db.user.findUniqueOrThrow({
    where: { id },
    select: { passwordHash: true, active: true },
  })
  if (!account.active || truncates(password) || !(await compare(password, account.passwordHash)))
    throw new ForbiddenException('Incorrect password')
  return account.passwordHash
}
