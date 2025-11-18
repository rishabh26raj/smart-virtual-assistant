import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { taskSchema, reminderSchema, meetingNoteSchema } from "@/lib/validations"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type")

    switch (type) {
      case "tasks":
        const tasks = await prisma.task.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" }
        })
        return NextResponse.json(tasks)

      case "reminders":
        const reminders = await prisma.reminder.findMany({
          where: { userId, isActive: true },
          orderBy: { remindAt: "asc" }
        })
        return NextResponse.json(reminders)

      case "meetings":
        const meetings = await prisma.meetingNote.findMany({
          where: { userId },
          orderBy: { date: "desc" }
        })
        return NextResponse.json(meetings)

      default:
        // Return all productivity data
        const [allTasks, allReminders, allMeetings] = await Promise.all([
          prisma.task.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" }
          }),
          prisma.reminder.findMany({
            where: { userId, isActive: true },
            orderBy: { remindAt: "asc" }
          }),
          prisma.meetingNote.findMany({
            where: { userId },
            orderBy: { date: "desc" }
          })
        ])

        return NextResponse.json({
          tasks: allTasks,
          reminders: allReminders,
          meetings: allMeetings
        })
    }
  } catch (error) {
    console.error("Productivity API error:", error)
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
    const userId = session.user.id

    switch (type) {
      case "create_task":
        const taskData = taskSchema.parse(data)
        const task = await prisma.task.create({
          data: {
            ...taskData,
            userId,
            dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null
          }
        })
        return NextResponse.json(task)

      case "create_reminder":
        const reminderData = reminderSchema.parse(data)
        const reminder = await prisma.reminder.create({
          data: {
            ...reminderData,
            userId,
            remindAt: new Date(reminderData.remindAt)
          }
        })
        return NextResponse.json(reminder)

        case "create_meeting":
          const meetingData = meetingNoteSchema.parse(data)
          const meeting = await prisma.meetingNote.create({
            data: {
              ...meetingData,
              userId,
              date: new Date(meetingData.date),
              attendees: Array.isArray(meetingData.attendees)
                ? meetingData.attendees.join(", ")  // convert array → string
                : meetingData.attendees,           // if already string
            }
          })
          return NextResponse.json(meeting)
        

      case "update_task":
        const { taskId, ...updateData } = data
        const updatedTask = await prisma.task.update({
          where: { id: taskId, userId },
          data: updateData
        })
        return NextResponse.json(updatedTask)

      case "delete_task":
        await prisma.task.delete({
          where: { id: data.taskId, userId }
        })
        return NextResponse.json({ message: "Task deleted" })

      case "delete_reminder":
        await prisma.reminder.delete({
          where: { id: data.reminderId, userId }
        })
        return NextResponse.json({ message: "Reminder deleted" })

      default:
        return NextResponse.json(
          { error: "Invalid operation type" },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error("Productivity API error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
