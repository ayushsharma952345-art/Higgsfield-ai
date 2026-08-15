import { prisma } from './prisma';
const DAY_MS = 86_400_000;
export const DAILY_CREDITS = Number(process.env.DAILY_CREDITS ?? 20);
export async function refreshDailyCredits(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (Date.now() - user.lastCreditRefresh.getTime() >= DAY_MS) {
    return prisma.user.update({ where: { id: userId }, data: { credits: DAILY_CREDITS, lastCreditRefresh: new Date() } });
  }
  return user;
}
export async function spendCredits(userId: string, cost: number) {
  const user = await refreshDailyCredits(userId);
  if (user.credits < cost) throw new Error('Not enough credits');
  return prisma.user.update({ where: { id: userId }, data: { credits: { decrement: cost } } });
}
