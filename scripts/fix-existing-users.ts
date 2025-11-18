import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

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

async function main() {
  console.log('🔧 Fixing existing users without EmployeeProfile...')

  // Find all approved users without EmployeeProfile
  const approvedUsersWithoutProfile = await prisma.user.findMany({
    where: {
      approvalStatus: 'APPROVED',
      employee: null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  })

  console.log(`Found ${approvedUsersWithoutProfile.length} approved users without EmployeeProfile`)

  for (const user of approvedUsersWithoutProfile) {
    try {
      const employeeId = user.role === 'HR' 
        ? `HR-${(await prisma.employeeProfile.count({ where: { employeeId: { startsWith: 'HR-' } } })) + 1}`.padStart(8, '0')
        : await generateEmployeeId()

      await prisma.employeeProfile.create({
        data: {
          userId: user.id,
          employeeId,
          department: user.role === 'HR' ? 'Human Resources' : 'General',
          designation: user.role === 'HR' ? 'HR Manager' : 'Associate',
          joinDate: new Date(),
        },
      })

      console.log(`✅ Created profile for ${user.name} (${user.email}) - Employee ID: ${employeeId}`)
    } catch (error) {
      console.error(`❌ Failed to create profile for ${user.name}:`, error)
    }
  }

  console.log('✅ Migration complete!')
}

main()
  .catch((e) => {
    console.error('❌ Error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

