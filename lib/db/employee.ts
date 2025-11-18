import { prisma } from "@/lib/prisma";

/**
 * Get employee profile by userId
 */
export async function getEmployeeProfile(userId: string) {
  return await prisma.employeeProfile.findUnique({
    where: { userId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });
}

/**
 * Get employee performance records
 */
export async function getEmployeePerformance(userId: string) {
  const profile = await prisma.employeeProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!profile) {
    return [];
  }

  return await prisma.performanceRecord.findMany({
    where: { employeeId: profile.id },
    orderBy: { date: "desc" },
    take: 10, // Last 10 performance records
  });
}

/**
 * Get employee attendance records
 */
export async function getEmployeeAttendance(userId: string, limit: number = 30) {
  const profile = await prisma.employeeProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!profile) {
    return [];
  }

  return await prisma.attendance.findMany({
    where: { employeeId: profile.id },
    orderBy: { date: "desc" },
    take: limit,
  });
}

/**
 * Get all employees (HR only)
 */
export async function getAllEmployees() {
  return await prisma.employeeProfile.findMany({
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
      _count: {
        select: {
          attendance: true,
          performance: true,
        },
      },
    },
    orderBy: {
      user: {
        name: "asc",
      },
    },
  });
}

/**
 * Save AI chat message
 */
export async function saveAIMessage(
  userId: string,
  sender: "user" | "assistant",
  message: string
) {
  return await prisma.aIChatMessage.create({
    data: {
      userId,
      sender,
      message,
    },
  });
}

/**
 * Save performance insight/record
 */
export async function savePerformanceInsight(
  employeeId: string,
  rating: number,
  notes: string
) {
  return await prisma.performanceRecord.create({
    data: {
      employeeId,
      rating,
      notes,
      date: new Date(),
    },
  });
}

