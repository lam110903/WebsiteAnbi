
/* eslint-disable @typescript-eslint/no-explicit-any */
import NextAuth from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';

// Provide a safe fallback `secret` for non-production environments to
// avoid MissingSecretError during local development. In production you
// must set `NEXTAUTH_SECRET` in your environment.
const NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET ?? (process.env.NODE_ENV !== 'production' ? 'dev-secret' : undefined);

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
  ],
  secret: NEXTAUTH_SECRET,
  callbacks: {
    async session({ session, token }: any) {
      // Include the user id on session for client usage
      if (token && session?.user) {
        (session.user as any).id = (token as any).sub;
      }
      return session;
    },
  },
};

export default NextAuth(authOptions);
