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

        // Get user's project IDs first (lightweight query)
        const projectWhere = projectId
            ? { id: projectId }
            : { OR: [{ ownerId: userId }, { members: { some: { userId } } }] };

        const projectIds = await prisma.project.findMany({
            where: projectWhere,
            select: { id: true },
        });
        const ids = projectIds.map(p => p.id);

        if (ids.length === 0) {
            return NextResponse.json({
                totalTasks: 0, completedTasks: 0, overdueTasks: 0, totalProjects: 0,
                statusCounts: { todo: 0, in_progress: 0, review: 0, done: 0 },
                priorityCounts: { urgent: 0, high: 0, medium: 0, low: 0 },
                memberStats: [], dailyData: [], projectStats: [],
            });
        }

        const taskWhere = { column: { projectId: { in: ids } } };
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        // Run all aggregations in parallel
        const [
            totalTasks,
            completedTasks,
            overdueTasks,
            statusGroups,
            priorityGroups,
            memberTaskGroups,
            dailyCreated,
            dailyCompleted,
            projectStats,
        ] = await Promise.all([
            // Total tasks
            prisma.task.count({ where: taskWhere }),

            // Completed tasks
            prisma.task.count({ where: { ...taskWhere, OR: [{ isDone: true }, { status: "done" }] } }),

            // Overdue tasks
            prisma.task.count({
                where: { ...taskWhere, dueDate: { lt: now }, isDone: false, status: { not: "done" } },
            }),

            // Status distribution
            prisma.task.groupBy({
                by: ["status"],
                where: taskWhere,
                _count: { id: true },
            }),

            // Priority distribution
            prisma.task.groupBy({
                by: ["priority"],
                where: taskWhere,
                _count: { id: true },
            }),

            // Tasks per assignee
            prisma.task.groupBy({
                by: ["assignedTo", "isDone", "status"],
                where: { ...taskWhere, assignedTo: { not: null } },
                _count: { id: true },
            }),

            // Daily created (last 30 days)
            prisma.task.groupBy({
                by: ["createdAt"],
                where: { ...taskWhere, createdAt: { gte: thirtyDaysAgo } },
                _count: { id: true },
            }),

            // Daily completed (last 30 days)
            prisma.task.groupBy({
                by: ["updatedAt"],
                where: {
                    ...taskWhere,
                    OR: [{ isDone: true }, { status: "done" }],
                    updatedAt: { gte: thirtyDaysAgo },
                },
                _count: { id: true },
            }),

            // Per-project stats
            prisma.project.findMany({
                where: { id: { in: ids } },
                select: {
                    id: true,
                    name: true,
                    _count: { select: { members: true } },
                    columns: {
                        select: {
                            _count: { select: { tasks: true } },
                            tasks: {
                                where: { OR: [{ isDone: true }, { status: "done" }] },
                                select: { id: true },
                            },
                        },
                    },
                },
            }),
        ]);

        // Build status counts from groupBy
        const statusCounts = { todo: 0, in_progress: 0, review: 0, done: 0 };
        for (const g of statusGroups) {
            if (g.status in statusCounts) {
                statusCounts[g.status as keyof typeof statusCounts] = g._count.id;
            }
        }

        // Build priority counts from groupBy
        const priorityCounts = { urgent: 0, high: 0, medium: 0, low: 0 };
        for (const g of priorityGroups) {
            if (g.priority in priorityCounts) {
                priorityCounts[g.priority as keyof typeof priorityCounts] = g._count.id;
            }
        }

        // Build member stats from groupBy
        const memberMap = new Map<string, { total: number; done: number }>();
        for (const g of memberTaskGroups) {
            if (!g.assignedTo) continue;
            const existing = memberMap.get(g.assignedTo) || { total: 0, done: 0 };
            existing.total += g._count.id;
            if (g.isDone || g.status === "done") existing.done += g._count.id;
            memberMap.set(g.assignedTo, existing);
        }

        // Fetch member names for the IDs we found
        const memberIds = Array.from(memberMap.keys());
        const memberNames = memberIds.length > 0
            ? await prisma.user.findMany({
                where: { id: { in: memberIds } },
                select: { id: true, name: true },
            })
            : [];
        const nameMap = new Map(memberNames.map(u => [u.id, u.name]));

        const memberStats = Array.from(memberMap.entries()).map(([id, stats]) => ({
            name: nameMap.get(id) || "Unknown",
            total: stats.total,
            done: stats.done,
        }));

        // Build daily data from groupBy results
        const createdByDay = new Map<string, number>();
        for (const g of dailyCreated) {
            const day = new Date(g.createdAt).toISOString().split("T")[0];
            createdByDay.set(day, (createdByDay.get(day) || 0) + g._count.id);
        }

        const completedByDay = new Map<string, number>();
        for (const g of dailyCompleted) {
            const day = new Date(g.updatedAt).toISOString().split("T")[0];
            completedByDay.set(day, (completedByDay.get(day) || 0) + g._count.id);
        }

        const dailyData = [];
        for (let d = 0; d < 30; d++) {
            const day = new Date(thirtyDaysAgo.getTime() + d * 24 * 60 * 60 * 1000);
            const dayStr = day.toISOString().split("T")[0];
            dailyData.push({
                date: dayStr,
                created: createdByDay.get(dayStr) || 0,
                completed: completedByDay.get(dayStr) || 0,
            });
        }

        // Build project stats from select results
        const projectStatsResult = projectStats.map(p => ({
            id: p.id,
            name: p.name,
            taskCount: p.columns.reduce((acc, c) => acc + c._count.tasks, 0),
            doneCount: p.columns.reduce((acc, c) => acc + c.tasks.length, 0),
            memberCount: p._count.members,
        }));

        return NextResponse.json({
            totalTasks,
            completedTasks,
            overdueTasks,
            totalProjects: ids.length,
            statusCounts,
            priorityCounts,
            memberStats,
            dailyData,
            projectStats: projectStatsResult,
        }, {
            headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" },
        });
    } catch (error) {
        console.error("Analytics error:", error);
        return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
    }
}
