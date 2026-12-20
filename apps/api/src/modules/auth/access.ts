import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'
import type { Principal, Role } from '@teyar/shared-types'
import { Database } from '../../database/database.module'

export const Public = () => SetMetadata('public', true)
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles)
export const Current = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest().user,
)
export const profile = { id: true, role: true, name: true, areaId: true } as const

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private db: Database,
    private jwt: JwtService,
    private reflector: Reflector,
  ) {}
  async canActivate(ctx: ExecutionContext) {
    const targets = [ctx.getHandler(), ctx.getClass()]
    if (this.reflector.getAllAndOverride('public', targets)) return true
    const req = ctx.switchToHttp().getRequest<Request & { user: Principal }>()
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]
    if (!token) throw new UnauthorizedException()
    let sid: string
    try {
      sid = this.jwt.verify(token, { algorithms: ['HS256'] }).sid
      if (typeof sid !== 'string') throw new Error()
    } catch {
      throw new UnauthorizedException()
    }
    const session = await this.db.session.findFirst({
      where: { id: sid, revokedAt: null, expiresAt: { gt: new Date() }, user: { active: true } },
      select: { user: { select: profile } },
    })
    if (!session) throw new UnauthorizedException()
    req.user = session.user
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', targets)
    return !roles || roles.includes(req.user.role)
  }
}

export function meterScope(user: Principal) {
  switch (user.role) {
    case 'ADMIN':
      return {}
    case 'ACCOUNTANT':
      return { areaId: user.areaId ?? -1 }
    case 'SUBSCRIBER':
      return { subscriberId: user.id }
  }
}
