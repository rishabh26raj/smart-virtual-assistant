import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET notifications for the current user
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const unreadOnly = searchParams.get("unreadOnly") === "true"
    const limit = parseInt(searchParams.get("limit") || "20")

    const where: any = {
      recipientId: session.user.id
    }

    if (unreadOnly) {
      where.isRead = false
    }

    const notifications = await prisma.notification.findMany({
      where,
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      take: limit
    })

    const unreadCount = await prisma.notification.count({
      where: {
        recipientId: session.user.id,
        isRead: false
      }
    })

    return NextResponse.json({
      notifications,
      unreadCount
    })
  } catch (error) {
    console.error("Error fetching notifications:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

// POST - Create notification or mark as read
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { action, notificationId, recipientId, title, message, type, relatedEntityId } = body

    // Mark notification as read
    if (action === "mark_read") {
      const notification = await prisma.notification.update({
        where: { id: notificationId },
        data: { isRead: true }
      })
      return NextResponse.json(notification)
    }

    // Mark all as read
    if (action === "mark_all_read") {
      await prisma.notification.updateMany({
        where: {
          recipientId: session.user.id,
          isRead: false
        },
        data: { isRead: true }
      })
      return NextResponse.json({ success: true })
    }

    // Create notification (HR only)
    if (action === "create") {
      if (session.user.role !== "HR") {
        return NextResponse.json({ error: "Only HR can create notifications" }, { status: 403 })
      }

      const notification = await prisma.notification.create({
        data: {
          recipientId,
          senderId: session.user.id,
          title,
          message,
          type: type || "GENERAL",
          relatedEntityId: relatedEntityId || null
        },
        include: {
          sender: true
        }
      })
      return NextResponse.json(notification)
    }

    // Delete notification
    if (action === "delete") {
      const notification = await prisma.notification.delete({
        where: { id: notificationId }
      })
      return NextResponse.json(notification)
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    )
  } catch (error) {
    console.error("Error processing notification:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
