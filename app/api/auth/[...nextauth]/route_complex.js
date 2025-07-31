import NextAuth from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import CredentialsProvider from 'next-auth/providers/credentials'
import { MongoDBAdapter } from '@auth/mongodb-adapter'
import { MongoClient } from 'mongodb'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'

// Create MongoDB client
let client
let clientPromise

if (process.env.NODE_ENV === 'development') {
  if (!global._mongoClientPromise) {
    client = new MongoClient(process.env.MONGODB_URI)
    global._mongoClientPromise = client.connect()
  }
  clientPromise = global._mongoClientPromise
} else {
  // In production mode, it's best to not use a global variable.
  client = new MongoClient(process.env.MONGODB_URI)
  clientPromise = client.connect()
}

const authOptions = {
  adapter: MongoDBAdapter(clientPromise),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code"
        }
      }
    }),
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            return null
          }

          const client = await clientPromise
          const db = client.db()
          const usersCollection = db.collection('users')

          // Find user by email
          const user = await usersCollection.findOne({ email: credentials.email })
          
          if (!user || !user.password) {
            return null
          }

          // Check password
          const isPasswordValid = await bcrypt.compare(credentials.password, user.password)
          
          if (!isPasswordValid) {
            return null
          }

          // Return user object
          return {
            id: user._id.toString(),
            userId: user._id.toString(),
            email: user.email,
            name: user.name,
            image: user.image,
            role: user.role || 'customer',
            loyaltyTier: user.loyaltyTier || 'bronze'
          }
        } catch (error) {
          console.error('Credentials authorization error:', error)
          return null
        }
      }
    })
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      try {
        // Connect to MongoDB
        const client = await clientPromise
        const db = client.db()
        const usersCollection = db.collection('users')

        // Check if user already exists
        let existingUser = await usersCollection.findOne({ email: user.email })

        if (!existingUser) {
          // Create new user in our custom users collection
          const newUser = {
            name: user.name,
            email: user.email,
            image: user.image,
            phone: '', // Will be updated later
            addresses: [],
            preferences: {
              notifications: {
                email: true,
                sms: false,
                whatsapp: false,
                push: true
              },
              language: 'en',
              currency: 'INR'
            },
            stats: {
              totalOrders: 0,
              totalSpent: 0,
              averageRating: 0
            },
            loyaltyTier: 'bronze',
            loyaltyPoints: 0,
            isVerified: true, // Google accounts are pre-verified
            authProvider: 'google',
            googleId: profile.sub,
            createdAt: new Date(),
            updatedAt: new Date()
          }

          const result = await usersCollection.insertOne(newUser)
          existingUser = { ...newUser, _id: result.insertedId }
        } else {
          // Update existing user with Google info if needed
          await usersCollection.updateOne(
            { email: user.email },
            {
              $set: {
                name: user.name,
                image: user.image,
                googleId: profile.sub,
                updatedAt: new Date()
              }
            }
          )
        }

        // Add user ID to the user object for JWT
        user.userId = existingUser._id.toString()
        user.role = existingUser.role || 'customer'
        user.loyaltyTier = existingUser.loyaltyTier || 'bronze'

        return true
      } catch (error) {
        console.error('Sign in error:', error)
        return false
      }
    },

    async jwt({ token, user, account }) {
      // Add custom fields to JWT token
      if (user) {
        token.userId = user.userId
        token.role = user.role
        token.loyaltyTier = user.loyaltyTier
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
  secret: process.env.NEXTAUTH_SECRET
}

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }