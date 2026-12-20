import { Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { compare } from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import type { Tokens } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { digest } from './browser-session'

export const profile = { id: true, role: true, name: true, areaId: true } as const
@Injectable()
export class Sessions {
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
  async signIn(email: string, password: string) {
    const user = await this.db.user.findUnique({ where: { email: email.toLowerCase() } })
    if (!user?.active || !(await compare(password, user.passwordHash)))
      throw new UnauthorizedException()
    return this.issue(user.id)
  }
  async rotate(refreshToken: string) {
    const [session] = await this.db.session.updateManyAndReturn({
      where: {
        tokenHash: digest(refreshToken),
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { active: true },
      },
      data: { revokedAt: new Date() },
    })
    if (!session) throw new UnauthorizedException()
    return this.issue(session.userId)
  }
  async current(lookup: { id: string } | { tokenHash: string }) {
    const session = await this.db.session.findFirst({
      where: { ...lookup, revokedAt: null, expiresAt: { gt: new Date() }, user: { active: true } },
      select: { user: { select: profile } },
    })
    return session?.user ?? null
  }
  async revoke(userId: number) {
    await this.db.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }
}
