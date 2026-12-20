import {
  Body,
  Req,
  Res,
  ForbiddenException,
  Controller,
  Get,
  HttpCode,
  Module,
  Post,
} from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { ApiProperty, ApiBearerAuth } from '@nestjs/swagger'
import { IsEmail, IsString, Length } from 'class-validator'
import type { Request, Response } from 'express'
import { browserHash, cookieName, cookieOptions } from './browser-session'
import { Sessions } from './sessions.service'
import type { Principal } from '@teyar/shared-types'

import { AccessGuard, Current, Public } from './access'

class Login {
  @ApiProperty() @IsEmail() email!: string
  @ApiProperty() @IsString() @Length(1, 72) password!: string
}
class Refresh {
  @ApiProperty() @IsString() @Length(64, 64) refreshToken!: string
}
@Controller('auth')
class AuthController {
  constructor(private sessions: Sessions) {}
  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() body: Login) {
    return this.sessions.signIn(body.email, body.password)
  }
  @Public()
  @Post('browser')
  @HttpCode(200)
  async browser(
    @Body() body: Login,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (req.get('X-Teyar-Client') !== 'web') throw new ForbiddenException()
    const tokens = await this.sessions.signIn(body.email, body.password)
    res.cookie(cookieName, tokens.refreshToken, cookieOptions)
    return { authenticated: true }
  }
  @Public()
  @Get('browser')
  async restore(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    res.setHeader('Cache-Control', 'no-store')
    const tokenHash = browserHash(req)
    if (!tokenHash) return { user: null }
    return { user: (await this.sessions.current({ tokenHash }))?.user ?? null }
  }
  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() body: Refresh) {
    return this.sessions.rotate(body.refreshToken)
  }
  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(204)
  async logout(@Current() user: Principal, @Res({ passthrough: true }) res: Response) {
    await this.sessions.revoke(user.id)
    res.clearCookie(cookieName, cookieOptions)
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
  providers: [Sessions, { provide: APP_GUARD, useClass: AccessGuard }],
  controllers: [AuthController],
})
export class AuthModule {}
