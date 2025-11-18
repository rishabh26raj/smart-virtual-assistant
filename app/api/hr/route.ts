import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id

    // Get HR data for the user
    const leaveBalance = await prisma.leaveBalance.findUnique({
      where: { userId }
    })

    const salaryDetails = await prisma.salaryDetails.findUnique({
      where: { userId }
    })

    // Get company policies (documents with HR category)
    const policies = await prisma.document.findMany({
      where: {
        category: { in: ["HR", "HR_POLICY", "COMPANY_RULES"] },
        OR: [
          { isPublic: true },
          { userId },
          { accessLevel: "EMPLOYEE" }
        ]
      },
      select: {
        id: true,
        title: true,
        content: true,
        createdAt: true
      }
    })

    return NextResponse.json({
      leaveBalance,
      salaryDetails,
      policies
    })
  } catch (error) {
    console.error("HR API error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { type, data } = body

    switch (type) {
      case "update_leave_balance":
        const updatedLeaveBalance = await prisma.leaveBalance.update({
          where: { userId: session.user.id },
          data: {
            usedAnnual: data.usedAnnual || 0,
            usedSick: data.usedSick || 0,
            usedPersonal: data.usedPersonal || 0,
          }
        })
        return NextResponse.json(updatedLeaveBalance)

      case "update_salary":
        const updatedSalary = await prisma.salaryDetails.update({
          where: { userId: session.user.id },
          data: {
            basicSalary: data.basicSalary || 0,
            allowances: data.allowances || 0,
            deductions: data.deductions || 0,
            netSalary: data.netSalary || 0,
          }
        })
        return NextResponse.json(updatedSalary)

      default:
        return NextResponse.json(
          { error: "Invalid operation type" },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error("HR API error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
