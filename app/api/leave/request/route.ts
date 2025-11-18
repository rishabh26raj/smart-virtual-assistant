import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const leaveRequestSchema = z.object({
  leaveType: z.enum(["ANNUAL", "SICK", "PERSONAL"]),
  startDate: z.string(),
  endDate: z.string(),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
});

// Create leave request
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { leaveType, startDate, endDate, reason } = leaveRequestSchema.parse(body);

    // Parse dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Validate dates
    if (start > end) {
      return NextResponse.json(
        { error: "End date must be on or after start date" },
        { status: 400 }
      );
    }

    // Allow same-day leave (start date can be today, but not in the past)
    const today = new Date()
    today.setHours(0, 0, 0, 0) // Reset to start of day
    const startDateOnly = new Date(start)
    startDateOnly.setHours(0, 0, 0, 0)
    
    if (startDateOnly < today) {
      return NextResponse.json(
        { error: "Start date cannot be in the past" },
        { status: 400 }
      );
    }

    // Calculate days (inclusive of both start and end dates)
    // If same day, it's 1 day
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    // Ensure minimum 1 day
    if (days < 1) {
      return NextResponse.json(
        { error: "Leave request must be for at least 1 day" },
        { status: 400 }
      );
    }

    // Check leave balance
    const leaveBalance = await prisma.leaveBalance.findUnique({
      where: { userId: session.user.id },
    });

    if (!leaveBalance) {
      return NextResponse.json(
        { error: "Leave balance not found. Please contact HR." },
        { status: 400 }
      );
    }

    // Check available leave
    let available = 0;
    switch (leaveType) {
      case "ANNUAL":
        available = leaveBalance.annualLeave - leaveBalance.usedAnnual;
        break;
      case "SICK":
        available = leaveBalance.sickLeave - leaveBalance.usedSick;
        break;
      case "PERSONAL":
        available = leaveBalance.personalLeave - leaveBalance.usedPersonal;
        break;
    }

    if (days > available) {
      return NextResponse.json(
        { 
          error: `Insufficient leave balance. Available: ${available} days, Requested: ${days} days` 
        },
        { status: 400 }
      );
    }

    // Create leave request
    const leaveRequest = await prisma.leaveRequest.create({
      data: {
        userId: session.user.id,
        leaveType,
        startDate: start,
        endDate: end,
        days,
        reason,
        status: "PENDING",
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Leave request submitted successfully. Waiting for HR approval.",
        leaveRequest,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Create leave request error:", error);
    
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

// Get user's leave requests
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status"); // PENDING, APPROVED, REJECTED

    const where: any = { userId: session.user.id };
    if (status) {
      where.status = status;
    }

    const leaveRequests = await prisma.leaveRequest.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ leaveRequests });
  } catch (error: any) {
    console.error("Get leave requests error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

