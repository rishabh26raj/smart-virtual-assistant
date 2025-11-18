import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const approveLeaveSchema = z.object({
  leaveRequestId: z.string(),
  action: z.enum(["APPROVE", "REJECT"]),
  rejectionReason: z.string().optional(),
});

// Get all leave requests (HR view)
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
        { error: "Only HR can view all leave requests" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status"); // PENDING, APPROVED, REJECTED

    const where: any = {};
    if (status) {
      where.status = status;
    }

    // Get all leave requests
    const leaveRequests = await prisma.leaveRequest.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            employee: {
              select: {
                department: true,
                designation: true,
              },
            },
          },
        },
      },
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

// Approve or reject leave request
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
        { error: "Only HR can approve leave requests" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { leaveRequestId, action, rejectionReason } = approveLeaveSchema.parse(body);

    // Get leave request
    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id: leaveRequestId },
      include: {
        user: {
          include: {
            leaveBalance: true,
          },
        },
      },
    });

    if (!leaveRequest) {
      return NextResponse.json(
        { error: "Leave request not found" },
        { status: 404 }
      );
    }

    if (leaveRequest.status !== "PENDING") {
      return NextResponse.json(
        { error: "Leave request has already been processed" },
        { status: 400 }
      );
    }

    // Update leave request status
    const updatedRequest = await prisma.leaveRequest.update({
      where: { id: leaveRequestId },
      data: {
        status: action === "APPROVE" ? "APPROVED" : "REJECTED",
        approvedBy: session.user.id,
        approvedAt: new Date(),
        rejectionReason: action === "REJECT" ? rejectionReason : null,
      },
    });

    // If approved, update leave balance
    if (action === "APPROVE" && leaveRequest.user.leaveBalance) {
      const leaveBalance = leaveRequest.user.leaveBalance;
      let updateData: any = {};

      switch (leaveRequest.leaveType) {
        case "ANNUAL":
          updateData.usedAnnual = leaveBalance.usedAnnual + leaveRequest.days;
          break;
        case "SICK":
          updateData.usedSick = leaveBalance.usedSick + leaveRequest.days;
          break;
        case "PERSONAL":
          updateData.usedPersonal = leaveBalance.usedPersonal + leaveRequest.days;
          break;
      }

      await prisma.leaveBalance.update({
        where: { id: leaveBalance.id },
        data: updateData,
      });
    }

    return NextResponse.json({
      message: `Leave request ${action === "APPROVE" ? "approved" : "rejected"} successfully`,
      leaveRequest: updatedRequest,
    });
  } catch (error: any) {
    console.error("Approve leave error:", error);
    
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

