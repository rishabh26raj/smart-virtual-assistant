import { PrismaClient } from '@prisma/client'
import { execSync } from 'child_process'
import { existsSync, unlinkSync } from 'fs'
import path from 'path'

const prisma = new PrismaClient()

async function main() {
  console.log('🗑️  Resetting database...')

  // Delete SQLite database file if it exists
  const dbPath = path.join(process.cwd(), 'prisma', 'dev.db')
  if (existsSync(dbPath)) {
    console.log('📁 Deleting existing database file...')
    try {
      unlinkSync(dbPath)
      console.log('✅ Database file deleted')
    } catch (error) {
      console.error('❌ Error deleting database file:', error)
    }
  }

  // Delete SQLite journal file if it exists
  const journalPath = path.join(process.cwd(), 'prisma', 'dev.db-journal')
  if (existsSync(journalPath)) {
    try {
      unlinkSync(journalPath)
      console.log('✅ Journal file deleted')
    } catch (error) {
      // Ignore errors
    }
  }

  // Push schema to create fresh database
  console.log('📊 Creating fresh database schema...')
  try {
    execSync('npx prisma db push --force-reset', { stdio: 'inherit' })
    console.log('✅ Database schema created')
  } catch (error) {
    console.error('❌ Error creating schema:', error)
    process.exit(1)
  }

  // Generate Prisma client
  console.log('🔧 Generating Prisma client...')
  try {
    execSync('npx prisma generate', { stdio: 'inherit' })
    console.log('✅ Prisma client generated')
  } catch (error) {
    console.error('❌ Error generating client:', error)
    process.exit(1)
  }

  // Seed database
  console.log('🌱 Seeding database...')
  try {
    execSync('npx prisma db seed', { stdio: 'inherit' })
    console.log('✅ Database seeded')
  } catch (error) {
    console.error('❌ Error seeding database:', error)
    process.exit(1)
  }

  console.log('🎉 Database reset complete!')
  console.log('\n📝 Next steps:')
  console.log('   1. Login with admin@aravin.com / password123 (HR role)')
  console.log('   2. Login with employee@aravin.com / password123 (Employee role)')
  console.log('   3. Create new accounts via /signup - they will need HR approval')
}

main()
  .catch((e) => {
    console.error('❌ Error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

