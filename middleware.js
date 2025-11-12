import { withAuth } from "next-auth/middleware"

export default withAuth(
  function middleware(req) {
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl
        const publicRoutes = [
          '/',
          '/track',
          '/contact',
          '/auth/signin',
          '/auth/signup',
          '/auth/error'
        ]
        if (publicRoutes.some(route => pathname.startsWith(route))) {
          return true
        }
        if (pathname.startsWith('/api/')) {
          return true
        }
        return !!token
      },
    },
  }
)

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}