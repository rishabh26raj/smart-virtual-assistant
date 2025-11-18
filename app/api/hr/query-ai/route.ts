import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { GoogleGenerativeAI } from "@google/generative-ai"

const GEMINI_API_KEY = process.env.GEMINI_API_KEY
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash-exp"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== "HR") {
      return NextResponse.json({ error: "Only HR can use data queries" }, { status: 403 })
    }

    const { query } = await request.json()

    if (!GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "AI service not configured" },
        { status: 500 }
      )
    }

    // Fetch all employee data
    const employees = await prisma.employeeProfile.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true
          }
        },
        attendance: {
          orderBy: { date: "desc" },
          take: 30
        },
        performance: {
          orderBy: { date: "desc" },
          take: 10
        }
      }
    })

    const departments = await prisma.employeeProfile.findMany({
      distinct: ["department"],
      select: { department: true }
    })

    // Build context from employee data
    let context = `You are an HR Analytics Assistant with access to company employee data.

Company Overview:
- Total Employees: ${employees.length}
- Departments: ${departments.map(d => d.department).join(", ")}

Employee Data Summary:
`
    
    employees.forEach((emp) => {
      const attendanceData = emp.attendance.map(a => `${a.date.toLocaleDateString()}: ${a.status}`).join(", ")
      const avgPerformance = emp.performance.length > 0 
        ? (emp.performance.reduce((sum, p) => sum + p.rating, 0) / emp.performance.length).toFixed(2)
        : "N/A"
      
      context += `\n- ${emp.user.name} (${emp.user.email})
  Department: ${emp.department}
  Designation: ${emp.designation}
  Join Date: ${emp.joinDate.toLocaleDateString()}
  Recent Attendance: ${attendanceData || "No records"}
  Avg Performance Rating: ${avgPerformance}/5
`
    })

    context += `\n\nUser Query: ${query}\n\nProvide a detailed analysis based on the employee data above. Be specific with numbers and insights.`

    // Call Gemini API
    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY)
    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL })

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: context }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1500,
      }
    })

    const response = result?.response?.text() || "Unable to generate response"

    // Save query to AI chat messages
    await prisma.aIChatMessage.create({
      data: {
        userId: session.user.id,
        sender: "user",
        message: query
      }
    })

    await prisma.aIChatMessage.create({
      data: {
        userId: session.user.id,
        sender: "assistant",
        message: response
      }
    })

    return NextResponse.json({
      query,
      response,
      dataPoints: {
        totalEmployees: employees.length,
        departments: departments.map(d => d.department)
      }
    })
  } catch (error) {
    console.error("Error in HR data query:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
