import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const profile = await prisma.employeeProfile.findUnique({
      where: { userId: session.user.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    return NextResponse.json({ profile })
  } catch (error) {
    console.error('Error fetching profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const name = formData.get('name') as string
    const bio = formData.get('bio') as string
    const phoneNumber = formData.get('phoneNumber') as string
    const location = formData.get('location') as string
    const profilePictureFile = formData.get('profilePicture') as File | null

    // Validate inputs
    if (!name || name.trim().length === 0) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    if (bio && bio.length > 500) {
      return NextResponse.json({ error: 'Bio cannot exceed 500 characters' }, { status: 400 })
    }

    let profilePictureUrl: string | undefined = undefined

    // Handle profile picture upload
    if (profilePictureFile) {
      // For now, we'll store as base64 in the database
      // In production, you'd want to use a cloud storage service like AWS S3, Cloudinary, etc.
      const buffer = await profilePictureFile.arrayBuffer()
      const base64 = Buffer.from(buffer).toString('base64')
      profilePictureUrl = `data:${profilePictureFile.type};base64,${base64}`
    }

    // Update user name
    await prisma.user.update({
      where: { id: session.user.id },
      data: { name },
    })

    // Update employee profile
    const updateData: any = {
      bio: bio || null,
      phoneNumber: phoneNumber || null,
      location: location || null,
    }

    if (profilePictureUrl) {
      updateData.profilePicture = profilePictureUrl
    }

    const updatedProfile = await prisma.employeeProfile.update({
      where: { userId: session.user.id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    return NextResponse.json({
      message: 'Profile updated successfully',
      profile: updatedProfile,
    })
  } catch (error) {
    console.error('Error updating profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
