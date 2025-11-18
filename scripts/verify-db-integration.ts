/**
 * Verify database integration
 */
import { prisma } from '../lib/prisma';

async function verifyIntegration() {
  try {
    console.log('🔍 Verifying database integration...\n');

    // Test connection
    await prisma.$connect();
    console.log('✅ Database connection: OK');

    // Check users
    const userCount = await prisma.user.count();
    console.log(`✅ Users in database: ${userCount}`);

    // Check employee profiles
    const employeeCount = await prisma.employeeProfile.count();
    console.log(`✅ Employee profiles: ${employeeCount}`);

    // Check AI messages table exists
    const messageCount = await prisma.aIChatMessage.count();
    console.log(`✅ AI chat messages table: OK (${messageCount} messages)`);

    // Check attendance table
    const attendanceCount = await prisma.attendance.count();
    console.log(`✅ Attendance records: ${attendanceCount}`);

    // Check performance records
    const performanceCount = await prisma.performanceRecord.count();
    console.log(`✅ Performance records: ${performanceCount}`);

    // Test a query
    const adminUser = await prisma.user.findUnique({
      where: { email: 'admin@aravin.com' },
      include: {
        employee: true,
        messages: true,
      },
    });

    if (adminUser) {
      console.log(`✅ Admin user found: ${adminUser.name} (${adminUser.role})`);
      console.log(`   - Has employee profile: ${adminUser.employee ? 'Yes' : 'No'}`);
      console.log(`   - Chat messages: ${adminUser.messages.length}`);
    }

    console.log('\n🎉 Database integration verified successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Start the dev server: npm run dev');
    console.log('   2. Login with: admin@aravin.com / password123');
    console.log('   3. Test the chat API at: /api/chat');

    await prisma.$disconnect();
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Database integration verification failed:');
    console.error(error.message);
    await prisma.$disconnect();
    process.exit(1);
  }
}

verifyIntegration();

