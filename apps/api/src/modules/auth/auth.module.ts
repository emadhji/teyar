import {
  Body,
  Controller,
  Get,
  HttpCode,
  Module,
  Post,
  UnauthorizedException,
} from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { JwtModule, JwtService } from '@nestjs/jwt'
import { ApiProperty, ApiBearerAuth } from '@nestjs/swagger'
import { IsEmail, IsString, Length } from 'class-validator'
import { randomBytes, createHash } from 'node:crypto'
import { compare } from 'bcryptjs'
import type { Principal, Tokens } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { AccessGuard, Current, Public } from './access'

class Login {
  @ApiProperty() @IsEmail() email!: string
  @ApiProperty() @IsString() @Length(1, 72) password!: string
}
class Refresh {
  @ApiProperty() @IsString() @Length(64, 64) refreshToken!: string
}
const digest = (token: string) => createHash('sha256').update(token).digest('hex')

@Controller('auth')
class AuthController {
  constructor(
    private db: Database,
    private jwt: JwtService,
  ) {}
  private async issue(userId: number): Promise<Tokens> {
    const refreshToken = randomBytes(32).toString('hex')
    const session = await this.db.session.create({
      data: {
        userId,
        tokenHash: digest(refreshToken),
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    })
    return { accessToken: this.jwt.sign({ sid: session.id }), refreshToken }
  }
  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body() body: Login) {
    const user = await this.db.user.findUnique({ where: { email: body.email.toLowerCase() } })
    if (!user?.active || !(await compare(body.password, user.passwordHash)))
      throw new UnauthorizedException()
    return this.issue(user.id)
  }
  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Body() body: Refresh) {
    const [session] = await this.db.session.updateManyAndReturn({
      where: {
        tokenHash: digest(body.refreshToken),
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { active: true },
      },
      data: { revokedAt: new Date() },
    })
    if (!session) throw new UnauthorizedException()
    return this.issue(session.userId)
  }
  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(204)
  async logout(@Current() user: Principal) {
    await this.db.session.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }
  @ApiBearerAuth() @Get('me') me(@Current() user: Principal) {
    return user
  }
}

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET
        if (!secret || secret.length < 32 || secret.startsWith('replace_'))
          throw new Error('Generate a private JWT_SECRET')
        return { secret, signOptions: { expiresIn: '15m', algorithm: 'HS256' } }
      },
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: AccessGuard }],
  controllers: [AuthController],
})
export class AuthModule {}
