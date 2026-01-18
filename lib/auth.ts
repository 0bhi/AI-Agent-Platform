/**
 * NextAuth authentication utilities
 * Provides helpers for user session management and authentication
 */

import { getServerSession } from "next-auth/next"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { redirect } from "next/navigation"

/**
 * Get the current authenticated session from NextAuth
 * Returns null if not authenticated
 */
export async function getSession() {
  try {
    const session = await getServerSession(authOptions)
    return session
  } catch (error) {
    console.error("Error getting session:", error)
    return null
  }
}

/**
 * Get the current user from the session
 * Returns null if not authenticated
 */
export async function getCurrentUser() {
  const session = await getSession()
  return session?.user ?? null
}

/**
 * Get the current user's ID
 * Returns null if not authenticated
 */
export async function getCurrentUserId(): Promise<string | null> {
  const session = await getSession()
  return session?.user?.id ?? null
}

/**
 * Require authentication - redirects to sign-in if not authenticated
 */
export async function requireAuth() {
  const session = await getSession()

  if (!session?.user?.id) {
    redirect("/auth/signin")
  }

  return session
}

/**
 * Get the current user's ID (throws if not authenticated)
 */
export async function requireUserId(): Promise<string> {
  const session = await requireAuth()
  return session.user.id
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  const session = await getSession()
  return !!session?.user?.id
}

