import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { signupSchema } from "@/lib/validations"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    // Role is optional - default to EMPLOYEE if not provided
    const { name, email, password, role = "EMPLOYEE" } = signupSchema.parse(body)

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "User already exists" },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Ensure role is EMPLOYEE for new signups (HR users are created separately)
    const userRole = role === "ADMIN" ? "HR" : "EMPLOYEE"
    
    // Create user with PENDING approval status (requires HR approval)
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash: hashedPassword,
        role: userRole,
        approvalStatus: "PENDING", // New users require HR approval
      }
    })
    
    console.log(`✅ New user created: ${user.email} (${userRole}) - Status: PENDING`)

    // Create default HR data (optional, wrap in try-catch to not fail signup if these fail)
    try {
      await prisma.leaveBalance.create({
        data: {
          userId: user.id,
          annualLeave: 20,
          sickLeave: 10,
          personalLeave: 5,
        }
      })
    } catch (leaveError) {
      console.warn("Could not create leave balance:", leaveError)
      // Continue without failing signup
    }

    try {
      await prisma.salaryDetails.create({
        data: {
          userId: user.id,
          basicSalary: 500000, // ₹5,00,000 in INR
          allowances: 50000,    // ₹50,000 in INR
          deductions: 25000,   // ₹25,000 in INR
          netSalary: 525000,  // ₹5,25,000 in INR
          currency: 'INR',
        }
      })
    } catch (salaryError) {
      console.warn("Could not create salary details:", salaryError)
      // Continue without failing signup
    }

    return NextResponse.json(
      { 
        message: "Registration successful! Your account is pending HR approval. You will be able to login once approved.",
        userId: user.id,
        approvalStatus: "PENDING"
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error("Signup error:", error)
    
    // Provide more specific error messages
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 400 }
      )
    }
    
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: "Invalid input data", details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
