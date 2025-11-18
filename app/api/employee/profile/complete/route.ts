import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

async function generateEmployeeId() {
  const lastProfile = await prisma.employeeProfile.findFirst({
    where: {
      employeeId: { startsWith: 'EMP-' },
    },
    orderBy: {
      createdAt: 'desc',
    },
    select: {
      employeeId: true,
    },
  })

  const match = lastProfile?.employeeId?.match(/(\d+)$/)
  const nextValue = match ? parseInt(match[1], 10) + 1 : (await prisma.employeeProfile.count()) + 1
  return `EMP-${nextValue.toString().padStart(4, '0')}`
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const name = formData.get('name') as string
    const department = formData.get('department') as string
    const designation = formData.get('designation') as string
    const phoneNumber = formData.get('phoneNumber') as string
    const location = formData.get('location') as string
    const bio = formData.get('bio') as string
    const profilePictureFile = formData.get('profilePicture') as File | null

    // Validate required fields
    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    if (!department || !department.trim()) {
      return NextResponse.json({ error: 'Department is required' }, { status: 400 })
    }

    if (!designation || !designation.trim()) {
      return NextResponse.json({ error: 'Designation is required' }, { status: 400 })
    }

    // Check if user is approved
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { approvalStatus: true, role: true },
    })

    if (!user || user.approvalStatus !== 'APPROVED') {
      return NextResponse.json(
        { error: 'Your account must be approved before completing profile' },
        { status: 403 }
      )
    }

    // Handle profile picture
    let profilePictureUrl: string | undefined = undefined
    if (profilePictureFile) {
      const buffer = await profilePictureFile.arrayBuffer()
      const base64 = Buffer.from(buffer).toString('base64')
      profilePictureUrl = `data:${profilePictureFile.type};base64,${base64}`
    }

    // Update user name
    await prisma.user.update({
      where: { id: session.user.id },
      data: { name: name.trim() },
    })

    // Check if EmployeeProfile exists
    const existingProfile = await prisma.employeeProfile.findUnique({
      where: { userId: session.user.id },
    })

    if (existingProfile) {
      // Update existing profile
      await prisma.employeeProfile.update({
        where: { userId: session.user.id },
        data: {
          department: department.trim(),
          designation: designation.trim(),
          phoneNumber: phoneNumber?.trim() || null,
          location: location?.trim() || null,
          bio: bio?.trim() || null,
          ...(profilePictureUrl && { profilePicture: profilePictureUrl }),
        },
      })
    } else {
      // Create new profile (shouldn't happen if approval flow works, but handle it)
      const employeeId = await generateEmployeeId()
      await prisma.employeeProfile.create({
        data: {
          userId: session.user.id,
          employeeId,
          department: department.trim(),
          designation: designation.trim(),
          joinDate: new Date(),
          phoneNumber: phoneNumber?.trim() || null,
          location: location?.trim() || null,
          bio: bio?.trim() || null,
          profilePicture: profilePictureUrl || null,
        },
      })
    }

    return NextResponse.json({
      message: 'Profile completed successfully',
      success: true,
    })
  } catch (error) {
    console.error('Error completing profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

