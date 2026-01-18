import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  })

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

/**
 * Helper to get or create a user in the database from NextAuth
 */
export async function getOrCreateUser(email: string, name?: string) {
  let user = await prisma.user.findUnique({
    where: { email },
  })

  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        name: name || null,
        plan: "free",
        tokenBalance: 0,
      },
    })
  } else if (name && user.name !== name) {
    // Update name if it changed
    user = await prisma.user.update({
      where: { id: user.id },
      data: { name },
    })
  }

  return user
}

