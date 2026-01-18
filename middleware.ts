import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    // Add any additional middleware logic here
    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Protect all routes except auth and public API routes
        const pathname = req.nextUrl.pathname
        
        // Public routes that don't require authentication
        const publicRoutes = [
          "/auth/signin",
          "/auth/signup",
          "/auth/signout",
          "/auth/error",
          "/auth/verify-request",
          "/api/auth",
        ]
        
        const isPublicRoute = publicRoutes.some((route) =>
          pathname.startsWith(route)
        )
        
        // If it's a public route, allow access
        if (isPublicRoute) {
          return true
        }
        
        // Otherwise, require authentication
        return !!token
      },
    },
  }
)

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}

