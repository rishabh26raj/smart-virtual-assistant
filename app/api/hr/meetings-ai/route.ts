import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { GoogleGenerativeAI } from "@google/generative-ai"

const GEMINI_API_KEY = process.env.GEMINI_API_KEY

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== "HR") {
      return NextResponse.json({ error: "Only HR can schedule meetings" }, { status: 403 })
    }

    const body = await request.json()
    const { action, userInput, meetingData } = body

    // Use AI to parse natural language meeting request
    if (action === "parse_natural_language") {
      if (!GEMINI_API_KEY) {
        return NextResponse.json(
          { error: "AI service not configured" },
          { status: 500 }
        )
      }

      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY)
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" })

      const prompt = `Parse this meeting request and extract structured data. Return JSON only.
      
User request: "${userInput}"

Extract and return a JSON object with these fields:
- title: (string) meeting title/subject
- date: (ISO 8601 datetime string, or null if not specified)
- attendees: (array of strings, or empty array)
- duration: (number in minutes, or 60 if not specified)
- notes: (string, any additional notes)

Return ONLY valid JSON, no other text.`

      const result = await model.generateContent(prompt)
      const responseText = result?.response?.text() || "{}"
      
      // Extract JSON from response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/)
      const parsedData = jsonMatch ? JSON.parse(jsonMatch[0]) : {}

      return NextResponse.json({
        success: true,
        parsedData
      })
    }

    // Create meeting
    if (action === "create") {
      const { title, date, attendees, duration, notes } = meetingData

      const meeting = await prisma.meetingNote.create({
        data: {
          userId: session.user.id,
          title,
          date: new Date(date),
          content: notes || "",
          attendees: attendees?.join(", ") || ""
        }
      })

      // Create notifications for attendees
      const attendeeEmails = attendees || []
      for (const email of attendeeEmails) {
        const attendeeUser = await prisma.user.findUnique({
          where: { email }
        })

        if (attendeeUser) {
          await prisma.notification.create({
            data: {
              recipientId: attendeeUser.id,
              senderId: session.user.id,
              title: `Meeting Scheduled: ${title}`,
              message: `${session.user.name} scheduled "${title}" on ${new Date(date).toLocaleString()} for ${duration || 60} minutes.`,
              type: "MEETING_SCHEDULED",
              relatedEntityId: meeting.id
            }
          })
        }
      }

      return NextResponse.json({
        success: true,
        meeting
      })
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    )
  } catch (error) {
    console.error("Error in meeting scheduler:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== "HR") {
      return NextResponse.json({ error: "Only HR can view meetings" }, { status: 403 })
    }

    const meetings = await prisma.meetingNote.findMany({
      where: {
        userId: session.user.id
      },
      orderBy: {
        date: "desc"
      },
      take: 20
    })

    return NextResponse.json({
      meetings
    })
  } catch (error) {
    console.error("Error fetching meetings:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
