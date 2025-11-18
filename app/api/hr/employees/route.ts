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

    if (session.user.role !== "HR") {
      return NextResponse.json({ error: "Only HR can view employee list" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const department = searchParams.get("department")
    const search = searchParams.get("search")

    // Build where clause
    const where: any = {
      user: {
        approvalStatus: "APPROVED"
      }
    }

    if (department) {
      where.department = department
    }

    if (search) {
      where.OR = [
        { user: { name: { contains: search, mode: "insensitive" } } },
        { user: { email: { contains: search, mode: "insensitive" } } },
        { designation: { contains: search, mode: "insensitive" } }
      ]
    }

    // Get total count
    const totalEmployees = await prisma.employeeProfile.count({
      where
    })

    // Get all employees with their profiles
    const employees = await prisma.employeeProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true
          }
        },
        _count: {
          select: {
            attendance: true,
            performance: true
          }
        }
      },
      orderBy: {
        joinDate: "desc"
      }
    })

    // Get departments for filter
    const departments = await prisma.employeeProfile.findMany({
      distinct: ["department"],
      select: {
        department: true
      },
      where: {
        user: {
          approvalStatus: "APPROVED"
        }
      }
    })

    return NextResponse.json({
      totalEmployees,
      employees,
      departments: departments.map(d => d.department)
    })
  } catch (error) {
    console.error("Error fetching employees:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
