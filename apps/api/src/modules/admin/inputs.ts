import {
  IsEmail,
  IsIn,
  IsInt,
  Length,
  Matches,
  Min,
  Max,
  IsDateString,
  IsString,
  MaxLength,
} from 'class-validator'
import { Transform } from 'class-transformer'
import { Confirmation } from '../accounts/confirm'
export class Named {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Length(2, 80)
  name!: string
}
export class NewUser extends Confirmation {
  @Matches(/\S/) @Length(2, 80) name!: string
  @IsEmail() email!: string
  @IsIn(['ACCOUNTANT', 'SUBSCRIBER', 'ADMIN']) role!: 'ACCOUNTANT' | 'SUBSCRIBER' | 'ADMIN'
  @IsInt() @Min(0) areaId!: number
  @Length(0, 40) accountNo!: string
  @Length(12, 72) initial!: string
}
export class Access extends Confirmation {
  @IsInt() @Min(1) id!: number
  @IsIn(['enable', 'disable', 'assign']) action!: 'enable' | 'disable' | 'assign'
  @IsInt() @Min(0) areaId!: number
}
export class Meter {
  @Matches(/^[0-9]{4,20}$/) number!: string
  @IsInt() @Min(1) subscriberId!: number
  @IsInt() @Min(1) areaId!: number
  @IsInt() @Min(1) tariffId!: number
}
export class Tariff extends Named {
  @Matches(/^[A-Za-z0-9_-]{2,30}$/) code!: string
  @Length(1, 500) tiers!: string
}
export class Period {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/) id!: string
  @Matches(/^\d{4}-\d\d-\d\d$/) @IsDateString({ strict: true }) startsAt!: string
  @Matches(/^\d{4}-\d\d-\d\d$/) @IsDateString({ strict: true }) endsAt!: string
  @Matches(/^\d{4}-\d\d-\d\d$/) @IsDateString({ strict: true }) dueAt!: string
}
export class FaultDecision {
  @IsIn(['IN_PROGRESS', 'REJECTED', 'RESOLVED']) state!: 'IN_PROGRESS' | 'REJECTED' | 'RESOLVED'
  @Matches(/\S/) @Length(3, 1000) decision!: string
}
export class Settings {
  @IsInt() @Min(1) @Max(500) reviewPercent!: number
  @IsString() @MaxLength(300) notice!: string
}
