import { compare } from 'bcryptjs';
import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { prisma } from './prisma';

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt' },
  providers: [CredentialsProvider({ name: 'Email', credentials: { email: {}, password: {} }, async authorize(credentials) {
    const email = String(credentials?.email ?? '').toLowerCase();
    const password = String(credentials?.password ?? '');
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await compare(password, user.passwordHash))) return null;
    return { id: user.id, email: user.email };
  }})],
  callbacks: { jwt: async ({ token, user }) => user ? { ...token, id: user.id } : token, session: async ({ session, token }) => ({ ...session, user: { ...session.user, id: token.id as string } }) },
  pages: { signIn: '/' }
};
