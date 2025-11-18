import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const approveUserSchema = z.object({
  userId: z.string(),
  action: z.enum(["APPROVE", "REJECT"]),
  rejectionReason: z.string().optional(),
  department: z.string().optional(),
  designation: z.string().optional(),
  joinDate: z.string().optional(),
});

async function generateEmployeeId() {
  const lastProfile = await prisma.employeeProfile.findFirst({
    where: {
      employeeId: { startsWith: "EMP-" },
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      employeeId: true,
    },
  });

  const match = lastProfile?.employeeId?.match(/(\d+)$/);
  const nextValue = match ? parseInt(match[1], 10) + 1 : (await prisma.employeeProfile.count()) + 1;
  return `EMP-${nextValue.toString().padStart(4, "0")}`;
}

async function ensureEmployeeProfile(
  userId: string,
  opts: { department?: string; designation?: string; joinDate?: string }
) {
  const existingProfile = await prisma.employeeProfile.findUnique({
    where: { userId },
  });

  if (existingProfile) {
    // Update with provided data if available
    if (opts.department || opts.designation) {
      return prisma.employeeProfile.update({
        where: { userId },
        data: {
          ...(opts.department && { department: opts.department.trim() }),
          ...(opts.designation && { designation: opts.designation.trim() }),
        },
      });
    }
    return existingProfile;
  }

  const newEmployeeId = await generateEmployeeId();
  const department = opts.department?.trim() || "General";
  const designation = opts.designation?.trim() || "Associate";
  const joinDate = opts.joinDate ? new Date(opts.joinDate) : new Date();

  // Create profile with minimal/default data - user will complete it on first login
  return prisma.employeeProfile.create({
    data: {
      userId,
      employeeId: newEmployeeId,
      department,
      designation,
      joinDate,
    },
  });
}

// Get pending user approvals
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is HR
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (user?.role !== "HR") {
      return NextResponse.json(
        { error: "Only HR can view approvals" },
        { status: 403 }
      );
    }

    // Get pending user approvals (only EMPLOYEE role - HR users are auto-approved)
    const pendingUsers = await prisma.user.findMany({
      where: {
        approvalStatus: "PENDING",
        role: "EMPLOYEE", // Only show employee signups for approval
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    console.log(`📋 Found ${pendingUsers.length} pending user approvals`);

    return NextResponse.json({ pendingUsers });
  } catch (error: any) {
    console.error("Get approvals error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

// Approve or reject user
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is HR
    const hrUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (hrUser?.role !== "HR") {
      return NextResponse.json(
        { error: "Only HR can approve users" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userId, action, rejectionReason, department, designation, joinDate } =
      approveUserSchema.parse(body);

    // Update user approval status
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        approvalStatus: action === "APPROVE" ? "APPROVED" : "REJECTED",
        approvedBy: session.user.id,
        approvedAt: new Date(),
      },
    });

    if (action === "APPROVE") {
      await ensureEmployeeProfile(userId, { department, designation, joinDate });
    }

    return NextResponse.json({
      message: `User ${action === "APPROVE" ? "approved" : "rejected"} successfully`,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        approvalStatus: updatedUser.approvalStatus,
      },
    });
  } catch (error: any) {
    console.error("Approve user error:", error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

