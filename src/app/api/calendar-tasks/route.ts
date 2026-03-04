import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
        const userId = session.user.id;

        // Get all project IDs where the user is owner or member
        const userProjects = await prisma.project.findMany({
            where: {
                OR: [{ ownerId: userId }, { members: { some: { userId } } }],
            },
            select: { id: true, name: true, slug: true, startDate: true, dueDate: true },
        });

        const projectIds = userProjects.map((p) => p.id);

        if (projectIds.length === 0) {
            return NextResponse.json({ tasks: [], projects: [] });
        }

        // Fetch all tasks with due dates across all user projects in a single query
        const tasks = await prisma.task.findMany({
            where: {
                column: { projectId: { in: projectIds } },
                dueDate: { not: null },
            },
            select: {
                id: true,
                title: true,
                dueDate: true,
                status: true,
                priority: true,
                column: {
                    select: {
                        project: {
                            select: {
                                slug: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        // Flatten the nested column.project into projectSlug and projectName
        const flatTasks = tasks.map((task) => ({
            id: task.id,
            title: task.title,
            dueDate: task.dueDate,
            status: task.status,
            priority: task.priority,
            projectSlug: task.column.project.slug,
            projectName: task.column.project.name,
        }));

        // Filter projects that have startDate or dueDate set
        const projects = userProjects
            .filter((p) => p.startDate || p.dueDate)
            .map((p) => ({
                id: p.id,
                name: p.name,
                slug: p.slug,
                startDate: p.startDate,
                dueDate: p.dueDate,
            }));

        return NextResponse.json({ tasks: flatTasks, projects });
    } catch (error) {
        console.error("Calendar tasks error:", error);
        return NextResponse.json({ error: "Failed to load calendar tasks" }, { status: 500 });
    }
}
