# Database Setup Guide

## Quick Start

If you're experiencing issues with no data showing up, follow these steps:

### 1. Reset Database (Fresh Start)

```bash
npm run db:reset
```

This will:
- Delete the existing database
- Create a fresh schema
- Seed with demo data (admin and employee accounts)

### 2. Login Credentials

After reset, you can login with:

**HR Account:**
- Email: `admin@aravin.com`
- Password: `password123`

**Employee Account:**
- Email: `employee@aravin.com`
- Password: `password123`

### 3. Fix Existing Users (If Needed)

If you have existing approved users without EmployeeProfile records:

```bash
npm run db:fix-users
```

This will create EmployeeProfile records for all approved users who don't have one.

## Registration Flow

1. **User Signs Up** → Account created with `PENDING` approval status
2. **HR Approves** → EmployeeProfile is automatically created with Employee Number
3. **User Can Login** → Once approved, user can access the dashboard

## Troubleshooting

### No Data Showing in Employee List

**Possible Causes:**
1. Users don't have EmployeeProfile records
   - **Solution:** Run `npm run db:fix-users`
   
2. Users are not approved
   - **Solution:** HR needs to approve users in the HR Dashboard

3. Database schema is out of sync
   - **Solution:** Run `npm run db:reset` for fresh start

### Can't Login After Signup

This is **expected behavior**. New signups require HR approval before they can log in.

**Solution:**
1. Login as HR (admin@aravin.com)
2. Go to HR Dashboard → User Approvals tab
3. Approve the pending user
4. User can now login

### Localhost Issues

The application works fine on localhost. If you're seeing errors:

1. Make sure the database file exists: `prisma/dev.db`
2. Check that Prisma client is generated: `npm run db:generate`
3. Verify environment variables are set (if using Gemini AI)

## Database Commands

```bash
# Reset database (fresh start)
npm run db:reset

# Fix existing users (add missing EmployeeProfiles)
npm run db:fix-users

# Generate Prisma client
npm run db:generate

# Push schema changes
npm run db:push

# Seed database
npm run db:seed

# Open Prisma Studio (database GUI)
npm run db:studio
```

## Schema Overview

- **User**: Base user account (email, password, role, approvalStatus)
- **EmployeeProfile**: Employee details (Employee Number, department, designation)
- **Notification**: In-app notifications (meetings, alerts)
- **LeaveRequest**: Leave requests and approvals
- **MeetingNote**: Scheduled meetings

## Important Notes

1. **EmployeeProfile is created automatically** when HR approves a user
2. **Employee Numbers are auto-generated** (EMP-0001, EMP-0002, etc.)
3. **HR users get HR- prefixed IDs** (HR-0001, HR-0002, etc.)
4. **Only approved users with EmployeeProfile** appear in the employee directory

