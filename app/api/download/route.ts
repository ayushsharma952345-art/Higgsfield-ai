import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
export async function GET(req: Request) {
  const session = await getServerSession(authOptions); const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const generationId = new URL(req.url).searchParams.get('id') ?? '';
  const generation = await prisma.generation.findFirst({ where: { id: generationId, userId: id, status: 'completed' } });
  if (!generation?.resultUrl) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const file = await fetch(generation.resultUrl);
  return new Response(file.body, { headers: { 'Content-Type': file.headers.get('Content-Type') ?? 'application/octet-stream', 'Content-Disposition': `attachment; filename="higgsfield-${generation.id}"` } });
}
