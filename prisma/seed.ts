import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Migrate existing users first (handle old password field)
  try {
    console.log('🔄 Migrating existing users...')
    
    // For SQLite, use pragma to check table info
    // For PostgreSQL, this would use information_schema
    // Since we're using SQLite now, skip the column check and just migrate data
    
    // Migrate ADMIN role to HR for all users (works for both SQLite and PostgreSQL)
    try {
      await prisma.$executeRawUnsafe(`
        UPDATE User
        SET role = 'HR'
        WHERE role = 'ADMIN'
      `);
    } catch (e) {
      // Ignore if no ADMIN users exist
    }
    
    // Ensure name is not null (SQLite compatible)
    try {
      await prisma.$executeRawUnsafe(`
        UPDATE User
        SET name = substr(email, 1, instr(email, '@') - 1)
        WHERE name IS NULL OR name = ''
      `);
    } catch (e) {
      // Ignore if no users with null names
    }
    
    console.log('✅ User migration completed');
  } catch (error: any) {
    console.warn('⚠️ Migration warning (this is OK if database is new):', error.message);
  }

  // Create demo users
  const hashedPassword = await bcrypt.hash('password123', 12)

  // Create admin user (HR role in new schema) - Auto-approved
  const admin = await prisma.user.upsert({
    where: { email: 'admin@aravin.com' },
    update: {
      // Migrate old password field to passwordHash if needed
      passwordHash: hashedPassword,
      role: 'HR' as any, // Type assertion for migration compatibility
      name: 'Admin User',
      approvalStatus: 'APPROVED' as any, // HR users are auto-approved
    },
    create: {
      email: 'admin@aravin.com',
      name: 'Admin User',
      passwordHash: hashedPassword,
      role: 'HR' as any, // Type assertion for migration compatibility
      approvalStatus: 'APPROVED' as any, // HR users are auto-approved
      emailVerified: new Date(),
    },
  })

  // Create employee user - Approved for demo
  const employee = await prisma.user.upsert({
    where: { email: 'employee@aravin.com' },
    update: {
      // Migrate old password field to passwordHash if needed
      passwordHash: hashedPassword,
      role: 'EMPLOYEE' as any, // Type assertion for migration compatibility
      name: 'John Employee',
      approvalStatus: 'APPROVED' as any, // Approved for demo purposes
    },
    create: {
      email: 'employee@aravin.com',
      name: 'John Employee',
      passwordHash: hashedPassword,
      role: 'EMPLOYEE' as any, // Type assertion for migration compatibility
      approvalStatus: 'APPROVED' as any, // Approved for demo purposes
      emailVerified: new Date(),
    },
  })

  console.log('✅ Users created:', { admin: admin.email, employee: employee.email })

  // Create employee profiles
  // HR Admin user - fully configured, no profile completion needed
  await prisma.employeeProfile.upsert({
    where: { userId: admin.id },
    update: {
      // Ensure admin always has complete profile
      employeeId: 'HR-0001',
      department: 'Human Resources',
      designation: 'HR Manager',
      location: 'Head Office',
      phoneNumber: '+91-9000000000',
      bio: 'Seasoned HR leader overseeing approvals and compliance.',
    },
    create: {
      userId: admin.id,
      employeeId: 'HR-0001',
      department: 'Human Resources',
      designation: 'HR Manager',
      joinDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
      location: 'Head Office',
      phoneNumber: '+91-9000000000',
      bio: 'Seasoned HR leader overseeing approvals and compliance.',
    },
  })

  await prisma.employeeProfile.upsert({
    where: { userId: employee.id },
    update: {},
    create: {
      userId: employee.id,
      employeeId: 'EMP-0001',
      department: 'Consulting',
      designation: 'Senior Consultant',
      joinDate: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
      location: 'Chennai, India',
      phoneNumber: '+91-9888888888',
      bio: 'Client-facing consultant focusing on delivery and reporting.',
    },
  })

  // Create leave balance for admin (HR users also have leave balance)
  await prisma.leaveBalance.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      annualLeave: 25,
      sickLeave: 12,
      personalLeave: 5,
      usedAnnual: 0,
      usedSick: 0,
      usedPersonal: 0,
    },
  })

  // Create salary details for admin
  await prisma.salaryDetails.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      basicSalary: 800000, // ₹8,00,000 in INR
      allowances: 100000,    // ₹1,00,000 in INR
      deductions: 50000,   // ₹50,000 in INR
      netSalary: 850000,  // ₹8,50,000 in INR
      currency: 'INR',
    },
  })

  // Create leave balance for employee
  await prisma.leaveBalance.upsert({
    where: { userId: employee.id },
    update: {},
    create: {
      userId: employee.id,
      annualLeave: 20,
      sickLeave: 10,
      personalLeave: 5,
      usedAnnual: 3,
      usedSick: 1,
      usedPersonal: 0,
    },
  })

  // Create salary details for employee
  await prisma.salaryDetails.upsert({
    where: { userId: employee.id },
    update: {},
    create: {
      userId: employee.id,
      basicSalary: 500000, // ₹5,00,000 in INR
      allowances: 50000,    // ₹50,000 in INR
      deductions: 25000,   // ₹25,000 in INR
      netSalary: 525000,  // ₹5,25,000 in INR
      currency: 'INR',
    },
  })

  // Create sample tasks
  const tasks = await Promise.all([
    prisma.task.create({
      data: {
        userId: employee.id,
        title: 'Complete project proposal',
        description: 'Draft and finalize the Q1 project proposal document',
        completed: false,
        priority: 'HIGH',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      },
    }),
    prisma.task.create({
      data: {
        userId: employee.id,
        title: 'Review team performance',
        description: 'Analyze Q4 team performance metrics',
        completed: true,
        priority: 'MEDIUM',
        dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      },
    }),
    prisma.task.create({
      data: {
        userId: employee.id,
        title: 'Update documentation',
        description: 'Update API documentation for new features',
        completed: false,
        priority: 'LOW',
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
      },
    }),
  ])

  // Create sample reminders
  const reminders = await Promise.all([
    prisma.reminder.create({
      data: {
        userId: employee.id,
        title: 'Team Meeting',
        message: 'Weekly team standup meeting at 10 AM',
        remindAt: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
        isActive: true,
      },
    }),
    prisma.reminder.create({
      data: {
        userId: employee.id,
        title: 'Project Deadline',
        message: 'Submit final project report',
        remindAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
        isActive: true,
      },
    }),
  ])

  // Create sample meeting notes
  const meetings = await Promise.all([
    prisma.meetingNote.create({
      data: {
        userId: employee.id,
        title: 'Weekly Team Sync',
        content: 'Discussed project progress, identified blockers, and planned next steps. Key decisions: prioritize feature A, delegate task B to Sarah.',
        date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        attendees: 'John Employee, Sarah Manager, Mike Developer',
      },
    }),
    prisma.meetingNote.create({
      data: {
        userId: employee.id,
        title: 'Client Presentation',
        content: 'Presented quarterly results to client. Positive feedback on deliverables. Next meeting scheduled for next month.',
        date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        attendees: 'John Employee, Client Rep, Sales Manager',
      },
    }),
  ])

  // Create sample documents (HR policies and company rules)
  const documents = await Promise.all([
    prisma.document.create({
      data: {
        userId: admin.id,
        title: 'Company Handbook',
        content: 'Welcome to Aravin Consultancy! This handbook contains essential information about company policies, procedures, and benefits.',
        category: 'HR_POLICY',
        accessLevel: 'PUBLIC',
        isPublic: true,
      },
    }),
    prisma.document.create({
      data: {
        userId: admin.id,
        title: 'Leave Policy (Detailed)',
        content: [
          'Overview: Employees accrue 1.66 days of annual leave per month (20 days/year).',
          'Requesting Leave: Submit via HR portal at least 3 working days prior.',
          'Sick Leave: 10 days/year. For 2+ days, attach a medical certificate.',
          'Carryover: Up to 5 days can be carried to next year; expires after Q1.',
          'Emergency Leave: Contact your manager immediately and file within 24 hours.',
        ].join('\n\n'),
        category: 'HR_POLICY',
        accessLevel: 'EMPLOYEE',
        isPublic: true,
      },
    }),
    prisma.document.create({
      data: {
        userId: admin.id,
        title: 'IT Security Policy (Summary)',
        content: [
          'Passwords: Minimum 12 chars; use a password manager; rotate every 180 days.',
          'MFA: Mandatory on all corporate accounts and VPN.',
          'Data Handling: Classify documents; confidential data must not be shared externally.',
          'Devices: Auto-lock after 5 minutes; encrypt drives; update OS/AV monthly.',
          'Incidents: Report within 1 hour using the incident form.',
        ].join('\n\n'),
        category: 'COMPANY_RULES',
        accessLevel: 'EMPLOYEE',
        isPublic: true,
      },
    }),
    prisma.document.create({
      data: {
        userId: admin.id,
        title: 'Employee Benefits Guide',
        content: 'Comprehensive guide to employee benefits including health insurance, retirement plans, and leave policies.',
        category: 'HR_POLICY',
        accessLevel: 'EMPLOYEE',
        isPublic: false,
      },
    }),
    prisma.document.create({
      data: {
        userId: admin.id,
        title: 'General Company Rules:',
        content: [
          '1. Work Hours: Standard hours are 9 AM to 6 PM with a 1-hour break. Flex scheduling permitted with manager approval.',
          '2. Leave Policy: Annual leave accrues monthly. Submit requests via the HR portal at least 3 days in advance.',
          '3. Remote Work: Allowed up to 3 days/week for eligible roles. Ensure availability during core hours (10 AM - 4 PM).',
          '4. Security: Use MFA, never share credentials, and report suspicious emails immediately.',
          '5. Meetings: Include agenda, start/end on time, and document decisions and action items.',
          '6. Code of Conduct: Treat colleagues with respect. Zero tolerance for harassment or discrimination.',
          '7. Data Handling: Classify documents appropriately. Confidential data must not be shared externally.',
          '8. Expense Policy: Pre-approval required for expenses over $200. Submit receipts within 10 days.',
          '9. Device Policy: Keep devices updated and locked. Report lost devices within 1 hour.',
          '10. Incident Reporting: Use the incident form in the portal. Major incidents must be escalated to the on-call lead.',
        ].join('\n'),
        category: 'COMPANY_RULES',
        accessLevel: 'EMPLOYEE',
        isPublic: true,
      },
    }),
    prisma.document.create({
      data: {
        userId: admin.id,
        title: 'Confidential Financial Report',
        content: 'Q4 financial performance and projections. Contains sensitive business information.',
        category: 'Finance',
        accessLevel: 'CONFIDENTIAL',
        isPublic: false,
      },
    }),
  ])

  console.log('✅ Sample data created:')
  console.log(`  - ${tasks.length} tasks`)
  console.log(`  - ${reminders.length} reminders`)
  console.log(`  - ${meetings.length} meeting notes`)
  console.log(`  - ${documents.length} documents`)

  console.log('🎉 Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
