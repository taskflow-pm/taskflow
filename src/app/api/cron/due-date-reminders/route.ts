import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendNotification } from "@/lib/notifications";

/**
 * GET /api/cron/due-date-reminders
 *
 * Checks for tasks with approaching or overdue due dates and sends notifications.
 * This can be called by:
 * - A cron job (Vercel Cron, external cron service, etc.)
 * - Manually for testing
 *
 * Protected by a simple CRON_SECRET or allows localhost.
 */
export async function GET(req: Request) {
    // Simple auth: check CRON_SECRET header or allow localhost
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;
    const url = new URL(req.url);
    const isLocalhost = url.hostname === "localhost" || url.hostname === "127.0.0.1";

    if (!isLocalhost && cronSecret && authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(23, 59, 59, 999);

    const today = new Date(now);
    today.setHours(0, 0, 0, 0);

    let reminded = 0;
    let overdue = 0;

    try {
        // 1. Find tasks due within the next 24 hours (not yet done)
        const dueSoonTasks = await prisma.task.findMany({
            where: {
                dueDate: { gte: today, lte: tomorrow },
                isDone: false,
                assignedTo: { not: null },
            },
            include: {
                assignee: { select: { id: true, name: true } },
                column: {
                    include: { project: { select: { id: true, name: true, slug: true } } },
                },
            },
        });

        for (const task of dueSoonTasks) {
            if (!task.assignedTo) continue;

            const dueDate = task.dueDate!;
            const formattedDate = dueDate.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
            });

            await sendNotification({
                userId: task.assignedTo,
                title: "Task Due Soon",
                message: `"${task.title}" is due ${formattedDate}`,
                type: "due_date_reminder",
                data: {
                    taskId: task.id,
                    projectId: task.column.projectId,
                    slug: task.column.project.slug,
                    taskTitle: task.title,
                    projectName: task.column.project.name,
                    dueDate: formattedDate,
                },
            });

            reminded++;
        }

        // 2. Find overdue tasks (due date has passed, not done)
        const overdueTasks = await prisma.task.findMany({
            where: {
                dueDate: { lt: today },
                isDone: false,
                assignedTo: { not: null },
            },
            include: {
                assignee: { select: { id: true, name: true } },
                column: {
                    include: { project: { select: { id: true, name: true, slug: true } } },
                },
            },
        });

        for (const task of overdueTasks) {
            if (!task.assignedTo) continue;

            const dueDate = task.dueDate!;
            const formattedDate = dueDate.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
            });

            // Check if we already sent an overdue notification today
            const alreadyNotified = await prisma.notification.findFirst({
                where: {
                    userId: task.assignedTo,
                    type: "task_overdue",
                    createdAt: { gte: today },
                    data: { contains: task.id },
                },
            });

            if (alreadyNotified) continue;

            await sendNotification({
                userId: task.assignedTo,
                title: "Task Overdue",
                message: `"${task.title}" was due ${formattedDate}`,
                type: "task_overdue",
                data: {
                    taskId: task.id,
                    projectId: task.column.projectId,
                    slug: task.column.project.slug,
                    taskTitle: task.title,
                    projectName: task.column.project.name,
                    dueDate: formattedDate,
                },
            });

            overdue++;
        }

        return NextResponse.json({
            success: true,
            reminded,
            overdue,
            total: reminded + overdue,
            timestamp: now.toISOString(),
        });
    } catch (error) {
        console.error("Due date reminder cron error:", error);
        return NextResponse.json({ error: "Failed to process reminders" }, { status: 500 });
    }
}
