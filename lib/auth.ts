import { NextAuthOptions } from "next-auth"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const user = await prisma.user.findUnique({
          where: {
            email: credentials.email
          }
        })

        if (!user) {
          return null
        }

        // Handle both old password field and new passwordHash field for migration
        const passwordToCheck = (user as any).passwordHash || (user as any).password;
        
        if (!passwordToCheck) {
          return null
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          passwordToCheck
        )

        // If password is valid and user has old password field, migrate to passwordHash
        if (isPasswordValid && (user as any).password && !(user as any).passwordHash) {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              passwordHash: (user as any).password,
              // Also migrate role if needed (ADMIN -> HR)
              role: user.role === 'ADMIN' || (user.role as any) === 'ADMIN' ? 'HR' : user.role,
            }
          })
        }

        if (!isPasswordValid) {
          return null
        }

        // Check if user is approved (HR users are auto-approved)
        if (user.role !== "HR" && user.approvalStatus !== "APPROVED") {
          throw new Error(
            user.approvalStatus === "PENDING"
              ? "Your account is pending HR approval. Please wait for approval before logging in."
              : "Your account has been rejected. Please contact HR for more information."
          )
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      }
    })
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!
        session.user.role = token.role as string
      }
      return session
    },
  },
  pages: {
    signIn: "/login",
  },
}
