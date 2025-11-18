import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { documentSchema } from "@/lib/validations"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id
    const userRole = session.user.role
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    const accessLevel = searchParams.get("accessLevel")

    // Build access filter based on user role
    let accessFilter = {
      OR: [
        { isPublic: true },
        { userId },
        { accessLevel: "PUBLIC" }
      ]
    }

    if (userRole === "ADMIN") {
      accessFilter.OR.push(
        { accessLevel: "ADMIN" },
        { accessLevel: "CONFIDENTIAL" }
      )
    } else if (userRole === "EMPLOYEE") {
      accessFilter.OR.push({ accessLevel: "EMPLOYEE" })
    }

    // Add category filter if specified
    const whereClause: any = accessFilter
    if (category) {
      whereClause.category = category
    }
    if (accessLevel) {
      whereClause.accessLevel = accessLevel
    }

    const documents = await prisma.document.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        content: true,
        category: true,
        accessLevel: true,
        isPublic: true,
        createdAt: true,
        user: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    })

    return NextResponse.json(documents)
  } catch (error) {
    console.error("Secure API error:", error)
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
    const userRole = session.user.role

    switch (type) {
      case "create_document":
        // Only admins can create confidential documents
        if (data.accessLevel === "CONFIDENTIAL" && userRole !== "ADMIN") {
          return NextResponse.json(
            { error: "Insufficient permissions" },
            { status: 403 }
          )
        }

        const documentData = documentSchema.parse(data)
        const document = await prisma.document.create({
          data: {
            ...documentData,
            userId
          }
        })
        return NextResponse.json(document)

      case "update_document":
        const { documentId, ...updateData } = data
        
        // Check if user owns the document or is admin
        const existingDoc = await prisma.document.findFirst({
          where: { id: documentId, userId }
        })

        if (!existingDoc && userRole !== "ADMIN") {
          return NextResponse.json(
            { error: "Document not found or insufficient permissions" },
            { status: 404 }
          )
        }

        const updatedDocument = await prisma.document.update({
          where: { id: documentId },
          data: updateData
        })
        return NextResponse.json(updatedDocument)

      case "delete_document":
        const docToDelete = await prisma.document.findFirst({
          where: { id: data.documentId, userId }
        })

        if (!docToDelete && userRole !== "ADMIN") {
          return NextResponse.json(
            { error: "Document not found or insufficient permissions" },
            { status: 404 }
          )
        }

        await prisma.document.delete({
          where: { id: data.documentId }
        })
        return NextResponse.json({ message: "Document deleted" })

      default:
        return NextResponse.json(
          { error: "Invalid operation type" },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error("Secure API error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
