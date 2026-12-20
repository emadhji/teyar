import type { Prisma } from '@prisma/client'
export async function notify(
  tx: Prisma.TransactionClient,
  userId: number,
  type: 'notifySupport' | 'notifyFinance',
  message: string,
) {
  const prefs = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: { notifyFinance: true, notifySupport: true },
  })
  if (prefs[type]) await tx.notification.create({ data: { userId, message } })
}
