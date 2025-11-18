/**
 * Migration script to update existing users from old schema to new schema
 * Run this after updating the Prisma schema and before using the app
 * 
 * Usage: npx tsx scripts/migrate-users.ts
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function migrateUsers() {
  console.log('🔄 Starting user migration...');

  try {
    // Get all users
    const users = await prisma.$queryRaw<Array<{
      id: string;
      email: string;
      name: string | null;
      password: string | null;
      passwordHash: string | null;
      role: string;
    }>>`
      SELECT id, email, name, password, "passwordHash", role
      FROM "User"
    `;

    console.log(`Found ${users.length} users to check`);

    for (const user of users) {
      // Migrate password field to passwordHash
      if (user.password && !user.passwordHash) {
        console.log(`Migrating password for user: ${user.email}`);
        await prisma.$executeRaw`
          UPDATE "User"
          SET "passwordHash" = ${user.password}
          WHERE id = ${user.id}
        `;
      }

      // Migrate role: ADMIN -> HR
      if (user.role === 'ADMIN') {
        console.log(`Migrating role for user: ${user.email} (ADMIN -> HR)`);
        await prisma.$executeRaw`
          UPDATE "User"
          SET role = 'HR'
          WHERE id = ${user.id}
        `;
      }

      // Ensure name is not null
      if (!user.name) {
        console.log(`Setting default name for user: ${user.email}`);
        await prisma.$executeRaw`
          UPDATE "User"
          SET name = ${user.email.split('@')[0]}
          WHERE id = ${user.id}
        `;
      }
    }

    console.log('✅ User migration completed!');
  } catch (error: any) {
    console.error('❌ Migration error:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

migrateUsers();

