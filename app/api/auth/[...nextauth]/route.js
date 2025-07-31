import NextAuth from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import jwt from 'jsonwebtoken'

const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || 'dummy-client-id',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'dummy-client-secret',
    })
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      // For now, just allow all sign-ins
      return true
    },

    async jwt({ token, user, account }) {
      // Add custom fields to JWT token
      if (user) {
        token.userId = user.id
        token.role = 'customer'
        token.loyaltyTier = 'bronze'
      }
      return token
    },

    async session({ session, token }) {
      // Add custom fields to session
      if (token) {
        session.user.userId = token.userId
        session.user.role = token.role
        session.user.loyaltyTier = token.loyaltyTier
        
        // Generate JWT token for API calls
        if (process.env.JWT_SECRET) {
          session.accessToken = jwt.sign(
            {
              userId: token.userId,
              email: token.email,
              role: token.role || 'customer'
            },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
          )
        }
      }
      return session
    },

    async redirect({ url, baseUrl }) {
      // Redirect to dashboard after successful sign in
      if (url.startsWith('/')) return `${baseUrl}${url}`
      else if (new URL(url).origin === baseUrl) return url
      return `${baseUrl}/dashboard`
    }
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error'
  },
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60 // 7 days
  },
  secret: process.env.NEXTAUTH_SECRET || 'fallback-secret-for-development'
}

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }