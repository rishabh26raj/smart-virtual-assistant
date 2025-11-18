# Admin User Setup

## HR Admin Account

**Email:** `admin@aravin.com`  
**Password:** `password123`  
**Role:** HR (Full Admin Access)  
**Employee ID:** HR-0001

### Profile Details
- **Department:** Human Resources
- **Designation:** HR Manager
- **Location:** Head Office
- **Phone:** +91-9000000000
- **Bio:** Seasoned HR leader overseeing approvals and compliance.

### Access & Features
- ✅ Full HR Dashboard access
- ✅ User approval/rejection
- ✅ Leave request management
- ✅ Employee directory
- ✅ Meeting scheduling with AI
- ✅ All HR features enabled
- ✅ **No profile completion modal** (HR users are excluded)

### Leave Balance
- Annual Leave: 25 days
- Sick Leave: 12 days
- Personal Leave: 5 days

### Salary Details
- Basic Salary: ₹8,00,000
- Allowances: ₹1,00,000
- Deductions: ₹50,000
- Net Salary: ₹8,50,000

## Employee Account (Demo)

**Email:** `employee@aravin.com`  
**Password:** `password123`  
**Role:** EMPLOYEE  
**Employee ID:** EMP-0001

## Registration Flow

### For New Employees:
1. **Signup** → Simple form (Name, Email, Password only)
2. **Wait for Approval** → HR must approve the account
3. **First Login** → Profile completion modal appears (if profile has defaults)
4. **Complete Profile** → Add department, designation, photo, etc.

### For HR Admin:
- ✅ Already fully configured
- ✅ No profile completion needed
- ✅ Immediate access to all features
- ✅ Profile completion modal **never shows** for HR users

## Database Reset

If you need to reset the database and restore the admin user:

```bash
npm run db:reset
```

This will:
- Delete old database
- Create fresh schema
- Seed with admin@aravin.com (password123) and employee@aravin.com (password123)
- Restore all demo data

## Verification

To verify the admin user exists and is properly configured:

1. Login with `admin@aravin.com` / `password123`
2. You should see the HR Dashboard (not employee dashboard)
3. No profile completion modal should appear
4. All HR features should be accessible

