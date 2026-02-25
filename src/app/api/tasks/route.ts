import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendNotification } from "@/lib/notifications";

export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { title, description, columnId, priority, status, dueDate, assignedTo } = await req.json();

    if (!title?.trim() || !columnId) {
        return NextResponse.json({ error: "Title and column are required" }, { status: 400 });
    }

    // Get max position in column
    const maxPos = await prisma.task.aggregate({
        where: { columnId },
        _max: { position: true },
    });

    const task = await prisma.task.create({
        data: {
            title: title.trim(),
            description: description || null,
            columnId,
            position: (maxPos._max.position ?? -1) + 1,
            priority: priority || "medium",
            status: status || "todo",
            dueDate: dueDate ? new Date(dueDate) : null,
            assignedTo: assignedTo || null,
            createdBy: session.user.id,
        },
        include: {
            assignee: { select: { id: true, name: true, email: true, avatar: true } },
            _count: { select: { comments: true, checklistItems: true } },
            checklistItems: { orderBy: { position: "asc" } },
        },
    });

    // Get project for activity log and notification data
    const column = await prisma.column.findUnique({
        where: { id: columnId },
        select: { projectId: true, project: { select: { name: true, slug: true } } },
    });

    if (column) {
        await prisma.activityLog.create({
            data: {
                projectId: column.projectId,
                userId: session.user.id,
                action: "created",
                entityType: "task",
                entityId: task.id,
                details: JSON.stringify({ title: task.title }),
            },
        });
    }

    // Notify assigned user via unified system (email + webhook + push)
    if (assignedTo && assignedTo !== session.user.id) {
        const formattedDue = dueDate
            ? new Date(dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
            : undefined;

        await sendNotification({
            userId: assignedTo,
            title: "Task Assigned",
            message: `You've been assigned to "${task.title}" in ${column?.project?.name || "a project"}`,
            type: "task_assigned",
            data: {
                taskId: task.id,
                projectId: column?.projectId,
                slug: column?.project?.slug,
                taskTitle: task.title,
                projectName: column?.project?.name,
                assignedByName: session.user.name,
                priority: priority || "medium",
                dueDate: formattedDue,
            },
        });
    }

    return NextResponse.json(task, { status: 201 });
}

export async function PUT(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id, title, description, columnId, position, priority, status, dueDate, assignedTo, isDone, isPinned } = await req.json();

    if (!id) return NextResponse.json({ error: "Task ID required" }, { status: 400 });

    const existingTask = await prisma.task.findUnique({
        where: { id },
        include: { column: { select: { projectId: true, project: { select: { name: true, slug: true } } } } },
    });

    if (!existingTask) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    const updateData: Record<string, unknown> = {};
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description || null;
    if (columnId !== undefined) updateData.columnId = columnId;
    if (position !== undefined) updateData.position = position;
    if (priority !== undefined) updateData.priority = priority;
    if (status !== undefined) updateData.status = status;
    if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;
    if (assignedTo !== undefined) updateData.assignedTo = assignedTo || null;
    if (isDone !== undefined) updateData.isDone = isDone;
    if (isPinned !== undefined) updateData.isPinned = isPinned;

    const task = await prisma.task.update({
        where: { id },
        data: updateData,
        include: {
            assignee: { select: { id: true, name: true, email: true, avatar: true } },
            _count: { select: { comments: true, checklistItems: true } },
            checklistItems: { orderBy: { position: "asc" } },
        },
    });

    // Notify if newly assigned via unified system
    if (assignedTo && assignedTo !== existingTask.assignedTo && assignedTo !== session.user.id) {
        const formattedDue = (dueDate !== undefined ? dueDate : existingTask.dueDate)
            ? new Date(dueDate !== undefined ? dueDate : existingTask.dueDate!).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
            : undefined;

        await sendNotification({
            userId: assignedTo,
            title: "Task Assigned",
            message: `You've been assigned to "${task.title}" in ${existingTask.column.project?.name || "a project"}`,
            type: "task_assigned",
            data: {
                taskId: task.id,
                projectId: existingTask.column.projectId,
                slug: existingTask.column.project?.slug,
                taskTitle: task.title,
                projectName: existingTask.column.project?.name,
                assignedByName: session.user.name,
                priority: priority || existingTask.priority,
                dueDate: formattedDue,
            },
        });
    }

    // Activity log
    await prisma.activityLog.create({
        data: {
            projectId: existingTask.column.projectId,
            userId: session.user.id,
            action: isDone !== undefined ? (isDone ? "completed" : "reopened") : "updated",
            entityType: "task",
            entityId: task.id,
            details: JSON.stringify({ title: task.title }),
        },
    });

    return NextResponse.json(task);
}

export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "Task ID required" }, { status: 400 });

    const task = await prisma.task.findUnique({
        where: { id },
        include: { column: { select: { projectId: true } } },
    });

    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    await prisma.task.delete({ where: { id } });

    await prisma.activityLog.create({
        data: {
            projectId: task.column.projectId,
            userId: session.user.id,
            action: "deleted",
            entityType: "task",
            entityId: id,
            details: JSON.stringify({ title: task.title }),
        },
    });

    return NextResponse.json({ success: true });
}
