import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common'
import { browserHash } from './browser-session'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'
import type { Principal, Role } from '@teyar/shared-types'
import { Sessions } from './sessions.service'

export const Public = () => SetMetadata('public', true)
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles)
export const CurrentSession = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest().sessionId,
)
export const Current = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest().user,
)
export { profile } from './sessions.service'

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private sessions: Sessions,
    private jwt: JwtService,
    private reflector: Reflector,
  ) {}
  async canActivate(ctx: ExecutionContext) {
    const targets = [ctx.getHandler(), ctx.getClass()]
    if (this.reflector.getAllAndOverride('public', targets)) return true
    const req = ctx.switchToHttp().getRequest<Request & { user: Principal; sessionId: string }>()
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]
    let lookup: { id: string } | { tokenHash: string }
    if (token) {
      try {
        const { sid } = this.jwt.verify(token, { algorithms: ['HS256'] })
        if (typeof sid !== 'string') throw new Error()
        lookup = { id: sid }
      } catch {
        throw new UnauthorizedException()
      }
    } else {
      const tokenHash = browserHash(req)
      if (!tokenHash) throw new UnauthorizedException()
      lookup = { tokenHash }
    }
    const session = await this.sessions.current(lookup)
    if (!session) throw new UnauthorizedException()
    req.user = session.user
    req.sessionId = session.id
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

// Financial and support history belongs to the original assignment.
export function historyScope(user: Principal) {
  return user.role === 'SUBSCRIBER'
    ? { assignment: { subscriberId: user.id } }
    : { meter: meterScope(user) }
}
