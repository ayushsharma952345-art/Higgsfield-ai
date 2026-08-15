import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authOptions } from '@/lib/auth';
import { generationCost, runFalGeneration, type GenerationKind } from '@/lib/fal';
import { prisma } from '@/lib/prisma';
import { spendCredits, refreshDailyCredits } from '@/lib/credits';
const schema = z.object({ type: z.enum(['textToImage','textToVideo','imageToVideo']), prompt: z.string().min(3).max(2000), inputImageUrl: z.string().url().optional() });
function userId(session: Awaited<ReturnType<typeof getServerSession>>) { return (session?.user as { id?: string } | undefined)?.id; }
export async function GET() {
  const session = await getServerSession(authOptions); const id = userId(session);
  if (!id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await refreshDailyCredits(id);
  const generations = await prisma.generation.findMany({ where: { userId: id }, orderBy: { createdAt: 'desc' }, take: 50 });
  return NextResponse.json({ credits: user.credits, generations });
}
export async function POST(req: Request) {
  const session = await getServerSession(authOptions); const id = userId(session);
  if (!id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  if (parsed.data.type === 'imageToVideo' && !parsed.data.inputImageUrl) return NextResponse.json({ error: 'imageToVideo requires inputImageUrl.' }, { status: 400 });
  const type = parsed.data.type as GenerationKind; const cost = generationCost[type];
  try { await spendCredits(id, cost); } catch { return NextResponse.json({ error: 'Not enough credits. Credits refresh daily.' }, { status: 402 }); }
  const generation = await prisma.generation.create({ data: { userId: id, type, prompt: parsed.data.prompt, inputImageUrl: parsed.data.inputImageUrl, cost } });
  try {
    const result = await runFalGeneration(type, parsed.data.prompt, parsed.data.inputImageUrl);
    const updated = await prisma.generation.update({ where: { id: generation.id }, data: { status: 'completed', resultUrl: result.url, providerRequestId: result.requestId } });
    const user = await refreshDailyCredits(id);
    return NextResponse.json({ generation: updated, credits: user.credits });
  } catch (error) {
    const updated = await prisma.generation.update({ where: { id: generation.id }, data: { status: 'failed', error: error instanceof Error ? error.message : 'Unknown error' } });
    return NextResponse.json({ error: updated.error, generation: updated }, { status: 502 });
  }
}
