import { hash } from 'bcryptjs';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { DAILY_CREDITS } from '@/lib/credits';
import { prisma } from '@/lib/prisma';
const schema = z.object({ email: z.string().email(), password: z.string().min(8) });
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: 'Valid email and 8+ character password required.' }, { status: 400 });
  try {
    const user = await prisma.user.create({ data: { email: parsed.data.email.toLowerCase(), passwordHash: await hash(parsed.data.password, 12), credits: DAILY_CREDITS } });
    return NextResponse.json({ id: user.id, email: user.email });
  } catch { return NextResponse.json({ error: 'Account already exists.' }, { status: 409 }); }
}
