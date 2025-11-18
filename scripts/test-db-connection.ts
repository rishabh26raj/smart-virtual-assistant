/**
 * Test database connection
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testConnection() {
  try {
    console.log('Testing database connection...');
    console.log('DATABASE_URL:', process.env.DATABASE_URL?.replace(/:[^:@]+@/, ':****@'));
    
    await prisma.$connect();
    console.log('✅ Database connection successful!');
    
    // Try a simple query
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Query test successful:', result);
    
    await prisma.$disconnect();
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Database connection failed:');
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    
    if (error.code === 'P1001') {
      console.error('\nPossible issues:');
      console.error('1. Database server is not running');
      console.error('2. Network/firewall blocking the connection');
      console.error('3. Incorrect connection string');
      console.error('4. SSL/TLS configuration issue');
    }
    
    await prisma.$disconnect();
    process.exit(1);
  }
}

testConnection();

