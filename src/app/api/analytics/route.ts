import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
        const { searchParams } = new URL(req.url);
        const projectId = searchParams.get("projectId");
        const userId = session.user.id;

        // Get all tasks in user's projects
        const projects = await prisma.project.findMany({
            where: projectId
                ? { id: projectId }
                : { OR: [{ ownerId: userId }, { members: { some: { userId } } }] },
            include: {
                columns: {
                    include: {
                        tasks: {
                            include: {
                                assignee: { select: { id: true, name: true } },
                            },
                        },
                    },
                },
                members: {
                    include: { user: { select: { id: true, name: true } } },
                },
            },
        });

        // Flatten tasks
        const allTasks = projects.flatMap(p => p.columns.flatMap(c => c.tasks));

        // Status distribution
        const statusCounts = {
            todo: allTasks.filter(t => t.status === "todo").length,
            in_progress: allTasks.filter(t => t.status === "in_progress").length,
            review: allTasks.filter(t => t.status === "review").length,
            done: allTasks.filter(t => t.status === "done").length,
        };

        // Priority distribution
        const priorityCounts = {
            urgent: allTasks.filter(t => t.priority === "urgent").length,
            high: allTasks.filter(t => t.priority === "high").length,
            medium: allTasks.filter(t => t.priority === "medium").length,
            low: allTasks.filter(t => t.priority === "low").length,
        };

        // Tasks per member
        const memberStats = new Map<string, { name: string; total: number; done: number }>();
        allTasks.forEach(t => {
            if (t.assignee) {
                const key = t.assignee.id;
                const existing = memberStats.get(key) || { name: t.assignee.name, total: 0, done: 0 };
                existing.total++;
                if (t.isDone || t.status === "done") existing.done++;
                memberStats.set(key, existing);
            }
        });

        // Tasks created over last 30 days (daily)
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const dailyData: { date: string; created: number; completed: number }[] = [];

        for (let d = 0; d < 30; d++) {
            const day = new Date(thirtyDaysAgo.getTime() + d * 24 * 60 * 60 * 1000);
            const dayStr = day.toISOString().split("T")[0];
            const nextDay = new Date(day.getTime() + 24 * 60 * 60 * 1000);

            const created = allTasks.filter(t => {
                const cd = new Date(t.createdAt);
                return cd >= day && cd < nextDay;
            }).length;

            const completed = allTasks.filter(t => {
                if (!t.isDone && t.status !== "done") return false;
                const ud = new Date(t.updatedAt);
                return ud >= day && ud < nextDay;
            }).length;

            dailyData.push({ date: dayStr, created, completed });
        }

        // Overdue tasks
        const overdue = allTasks.filter(t => t.dueDate && new Date(t.dueDate) < now && !t.isDone && t.status !== "done").length;

        // Project stats
        const projectStats = projects.map(p => ({
            id: p.id,
            name: p.name,
            taskCount: p.columns.reduce((acc: number, c) => acc + c.tasks.length, 0),
            doneCount: p.columns.reduce((acc: number, c) => acc + c.tasks.filter(t => t.isDone || t.status === "done").length, 0),
            memberCount: p.members.length,
        }));

        return NextResponse.json({
            totalTasks: allTasks.length,
            completedTasks: allTasks.filter(t => t.isDone || t.status === "done").length,
            overdueTasks: overdue,
            totalProjects: projects.length,
            statusCounts,
            priorityCounts,
            memberStats: Array.from(memberStats.values()),
            dailyData,
            projectStats,
        });
    } catch (error) {
        console.error("Analytics error:", error);
        return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
    }
}

