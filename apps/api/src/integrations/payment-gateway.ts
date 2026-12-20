import { ForbiddenException, Injectable } from '@nestjs/common'

@Injectable()
export class DemoGateway {
  authorize(userId: number, requestId: string) {
    if (process.env.NODE_ENV === 'production' || process.env.ENABLE_DEMO_PAYMENTS !== 'true')
      throw new ForbiddenException('Demo payments disabled')
    return 'demo:' + userId + ':' + requestId
  }
}
