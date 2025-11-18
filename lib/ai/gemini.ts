import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "@/lib/prisma";
import {
  getEmployeeProfile,
  getEmployeePerformance,
  getEmployeeAttendance,
  getAllEmployees,
  saveAIMessage,
} from "@/lib/db/employee";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash-exp";

type RoleType = "HR" | "EMPLOYEE";

interface PersonalContext {
  profile: Awaited<ReturnType<typeof getEmployeeProfile>> | null;
  performance: Awaited<ReturnType<typeof getEmployeePerformance>>;
  attendance: Awaited<ReturnType<typeof getEmployeeAttendance>>;
  leaveBalance: Awaited<ReturnType<typeof prisma.leaveBalance.findUnique>>;
  salaryDetails: Awaited<ReturnType<typeof prisma.salaryDetails.findUnique>>;
  tasks: Awaited<ReturnType<typeof prisma.task.findMany>>;
  reminders: Awaited<ReturnType<typeof prisma.reminder.findMany>>;
  meetings: Awaited<ReturnType<typeof prisma.meetingNote.findMany>>;
}

interface OrgContext {
  employees: Awaited<ReturnType<typeof getAllEmployees>>;
  hrProfile?: Awaited<ReturnType<typeof getEmployeeProfile>> | null;
  hrPerformance?: Awaited<ReturnType<typeof getEmployeePerformance>>;
  hrAttendance?: Awaited<ReturnType<typeof getEmployeeAttendance>>;
}

interface FallbackContext {
  personal?: PersonalContext;
  org?: OrgContext;
  documents?: Awaited<ReturnType<typeof prisma.document.findMany>>;
}

if (!GEMINI_API_KEY) {
  console.warn("GEMINI_API_KEY is not set. Using fallback responses for AI assistant.");
}

/**
 * Get system prompt based on user role
 */
function getSystemPrompt(role: RoleType, userName: string): string {
  if (role === "HR") {
    return `You are an AI HR Assistant helping HR managers manage employee data and answer questions about the workforce.

Your capabilities:
- Answer questions about employee profiles, attendance, and performance
- Provide insights on employee data
- Help with HR-related queries
- Analyze trends across the organization

Current user: ${userName} (HR Manager)
Be professional, helpful, and data-driven in your responses.`;
  } else {
    return `You are an AI HR Assistant helping employees with their personal HR information.

Your capabilities:
- Answer questions about their own profile, attendance, and performance
- Provide insights on their personal data
- Help with HR-related queries about their own information
- Be supportive and clear

Current user: ${userName} (Employee)
You can ONLY access information about the logged-in employee. Be helpful and friendly.`;
  }
}

/**
 * Build context string from employee data
 */
function buildEmployeeContext(
  profile: any,
  performance: any[],
  attendance: any[]
): string {
  let context = `\nEmployee Profile:\n`;
  context += `- Name: ${profile.user.name}\n`;
  context += `- Email: ${profile.user.email}\n`;
  context += `- Department: ${profile.department}\n`;
  context += `- Designation: ${profile.designation}\n`;
  context += `- Join Date: ${profile.joinDate.toLocaleDateString()}\n`;

  if (performance.length > 0) {
    context += `\nRecent Performance Records:\n`;
    performance.slice(0, 5).forEach((p) => {
      context += `- Date: ${p.date.toLocaleDateString()}, Rating: ${p.rating}/5, Notes: ${p.notes.substring(0, 100)}\n`;
    });
  }

  if (attendance.length > 0) {
    const recentAttendance = attendance.slice(0, 10);
    const presentCount = recentAttendance.filter((a) => a.status === "PRESENT").length;
    const absentCount = recentAttendance.filter((a) => a.status === "ABSENT").length;
    context += `\nRecent Attendance (Last 10 records):\n`;
    context += `- Present: ${presentCount}, Absent: ${absentCount}\n`;
    context += `- Recent records: ${recentAttendance.map((a) => `${a.date.toLocaleDateString()}: ${a.status}`).join(", ")}\n`;
  }

  return context;
}

/**
 * Build context for HR users (all employees)
 */
function buildHRContext(employees: any[]): string {
  let context = `\nOrganization Overview:\n`;
  context += `- Total Employees: ${employees.length}\n`;

  if (employees.length > 0) {
    context += `\nEmployee List:\n`;
    employees.slice(0, 10).forEach((emp) => {
      context += `- ${emp.user.name} (${emp.user.email}): ${emp.department}, ${emp.designation}\n`;
      context += `  - Attendance Records: ${emp._count.attendance}, Performance Records: ${emp._count.performance}\n`;
    });
  }

  return context;
}

/**
 * Run Gemini chat with role-based context
 */
function summarizeTasks(tasks: PersonalContext["tasks"]) {
  if (!tasks?.length) return "No recent tasks on record.";
  const pending = tasks.filter((t) => !t.completed).slice(0, 3);
  return pending.length
    ? `Pending tasks: ${pending.map((t) => t.title).join(", ")}.`
    : "All tracked tasks are completed.";
}

function summarizeReminders(reminders: PersonalContext["reminders"]) {
  if (!reminders?.length) return "No active reminders.";
  const upcoming = reminders
    .slice(0, 3)
    .map((r) => `${r.title} at ${new Date(r.remindAt).toLocaleString()}`)
    .join("; ");
  return `Upcoming reminders: ${upcoming}.`;
}

function summarizeMeetings(meetings: PersonalContext["meetings"]) {
  if (!meetings?.length) return "No recent meetings recorded.";
  return `Recent meetings include ${meetings
    .slice(0, 3)
    .map((m) => `"${m.title}"`)
    .join(", ")}.`;
}

function buildFallbackResponse(
  query: string,
  role: RoleType,
  context: FallbackContext
) {
  const lines: string[] = [];
  const q = query.toLowerCase();

  if (role === "EMPLOYEE" && context.personal) {
    const { leaveBalance, salaryDetails, tasks, reminders, meetings, profile } =
      context.personal;

    if (q.includes("leave") && leaveBalance) {
      lines.push(
        `Leave balance — Annual: ${
          leaveBalance.annualLeave - leaveBalance.usedAnnual
        } remaining out of ${leaveBalance.annualLeave}, Sick: ${
          leaveBalance.sickLeave - leaveBalance.usedSick
        } of ${leaveBalance.sickLeave}, Personal: ${
          leaveBalance.personalLeave - leaveBalance.usedPersonal
        } of ${leaveBalance.personalLeave}.`
      );
    }

    if (q.includes("salary") && salaryDetails) {
      lines.push(
        `Your current salary package: basic ${salaryDetails.basicSalary} ${
          salaryDetails.currency
        }, allowances ${salaryDetails.allowances}, deductions ${
          salaryDetails.deductions
        }, net ${salaryDetails.netSalary}.`
      );
    }

    if (!lines.length && profile) {
      lines.push(
        `You are recorded as ${profile.user.name} (${profile.employeeId}) in ${profile.department}, designation ${profile.designation}.`
      );
    }

    lines.push(summarizeTasks(tasks));
    lines.push(summarizeReminders(reminders));
    lines.push(summarizeMeetings(meetings));
  }

  if (role === "HR" && context.org) {
    const total = context.org.employees.length;
    const departments = Array.from(
      new Set(context.org.employees.map((emp) => emp.department))
    );

    lines.push(
      `Organization snapshot: ${total} employees across ${departments.length} departments (${departments.join(
        ", "
      )}).`
    );

    const match = context.org.employees.find((emp) =>
      [emp.user.name, emp.user.email, emp.department, emp.designation]
        .filter(Boolean)
        .some((field) =>
          field?.toString().toLowerCase().includes(query.toLowerCase())
        )
    );
    if (match) {
      lines.push(
        `Closest match: ${match.user.name} (${match.employeeId}) in ${match.department} as ${match.designation}.`
      );
    }

    if (context.org.hrProfile) {
      lines.push(
        `Your employee number is ${context.org.hrProfile.employeeId}.`
      );
    }
  }

  if (context.documents?.length) {
    const docMatch = context.documents.find((doc) =>
      doc.title.toLowerCase().includes(q)
    );
    if (docMatch) {
      lines.push(
        `Reference document "${docMatch.title}": ${docMatch.content
          .split("\n")
          .slice(0, 2)
          .join(" ")}`
      );
    }
  }

  if (!lines.length) {
    lines.push(
      "I couldn't find a direct match, but I'm using the available HR data to guide you. Please provide more specifics if you need deeper analysis."
    );
  }

  return `I couldn't reach the AI model, so here's a data-backed reply:\n- ${lines.join(
    "\n- "
  )}\n\nNeed deeper research? Let me know and I'll gather more details from our records.`;
}

export async function runGeminiChat(
  userId: string,
  userMessage: string
): Promise<string> {
  // Load user and role
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  const role = user.role as RoleType;

  // Save user message
  await saveAIMessage(userId, "user", userMessage);

  const fallbackContext: FallbackContext = {};
  let context = getSystemPrompt(role, user.name || user.email);

  if (role === "EMPLOYEE") {
    const [
      profile,
      performance,
      attendance,
      leaveBalance,
      salaryDetails,
      tasks,
      reminders,
      meetings,
    ] = await Promise.all([
      getEmployeeProfile(userId),
      getEmployeePerformance(userId),
      getEmployeeAttendance(userId),
      prisma.leaveBalance.findUnique({ where: { userId } }),
      prisma.salaryDetails.findUnique({ where: { userId } }),
      prisma.task.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.reminder.findMany({
        where: { userId, isActive: true },
        orderBy: { remindAt: "asc" },
        take: 5,
      }),
      prisma.meetingNote.findMany({
        where: { userId },
        orderBy: { date: "desc" },
        take: 5,
      }),
    ]);

    fallbackContext.personal = {
      profile,
      performance,
      attendance,
      leaveBalance,
      salaryDetails,
      tasks,
      reminders,
      meetings,
    };

    if (profile) {
      context += buildEmployeeContext(profile, performance, attendance);
    } else {
      context += `\nNote: Employee profile not yet created for this user.\n`;
    }
  } else {
    const employees = await getAllEmployees();
    const hrProfile = await getEmployeeProfile(userId);
    const [hrPerformance, hrAttendance] = hrProfile
      ? await Promise.all([
          getEmployeePerformance(userId),
          getEmployeeAttendance(userId),
        ])
      : [[], []];

    fallbackContext.org = {
      employees,
      hrProfile,
      hrPerformance,
      hrAttendance,
    };

    context += buildHRContext(employees);
    if (hrProfile) {
      context += `\n\nYour Personal Profile:`;
      context += buildEmployeeContext(hrProfile, hrPerformance, hrAttendance);
    }
  }

  fallbackContext.documents = await prisma.document.findMany({
    where: { isPublic: true },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  // Add user query
  context += `\n\nUser Query: ${userMessage}\n\nPlease provide a helpful response based on the context above.`;

  let assistantMessage: string;

  if (GEMINI_API_KEY) {
    try {
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
      const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: context }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1000,
        },
      });
      assistantMessage =
        result?.response?.text() ||
        buildFallbackResponse(userMessage, role, fallbackContext);
    } catch (error) {
      console.error("Gemini API call failed, using fallback response.", error);
      assistantMessage = buildFallbackResponse(
        userMessage,
        role,
        fallbackContext
      );
    }
  } else {
    assistantMessage = buildFallbackResponse(userMessage, role, fallbackContext);
  }

  await saveAIMessage(userId, "assistant", assistantMessage);
  return assistantMessage;
}

