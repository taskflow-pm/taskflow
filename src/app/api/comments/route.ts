import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendNotification } from "@/lib/notifications";

export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const taskId = searchParams.get("taskId");

    if (!taskId) return NextResponse.json({ error: "Task ID required" }, { status: 400 });

    const comments = await prisma.taskComment.findMany({
        where: { taskId },
        include: {
            user: { select: { id: true, name: true, email: true, avatar: true } },
        },
        orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(comments);
}

export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { taskId, content, mentions } = await req.json();

    if (!taskId || !content?.trim()) {
        return NextResponse.json({ error: "Task ID and content are required" }, { status: 400 });
    }

    // Parse mentioned user IDs from the HTML content
    const mentionedIds: string[] = mentions || [];

    const comment = await prisma.taskComment.create({
        data: {
            taskId,
            userId: session.user.id,
            content: content.trim(),
            mentions: mentionedIds.length > 0 ? JSON.stringify(mentionedIds) : null,
        },
        include: {
            user: { select: { id: true, name: true, email: true, avatar: true } },
        },
    });

    // Get task + project info for notifications
    const task = await prisma.task.findUnique({
        where: { id: taskId },
        include: { column: { select: { projectId: true, project: { select: { name: true } } } } },
    });

    // Notify mentioned users
    if (mentionedIds.length > 0 && task) {
        for (const mentionedUserId of mentionedIds) {
            if (mentionedUserId === session.user.id) continue; // Don't notify self

            await sendNotification({
                userId: mentionedUserId,
                title: "You were mentioned",
                message: `${session.user.name} mentioned you in a comment on "${task.title}" in ${task.column.project.name}`,
                type: "mention",
                data: {
                    taskId: task.id,
                    projectId: task.column.projectId,
                    commentId: comment.id,
                    mentionedBy: session.user.id,
                    mentionedByName: session.user.name,
                },
            });
        }
    }

    // Notify task assignee if different from commenter
    if (task?.assignedTo && task.assignedTo !== session.user.id && !mentionedIds.includes(task.assignedTo)) {
        await sendNotification({
            userId: task.assignedTo,
            title: "New comment on your task",
            message: `${session.user.name} commented on "${task.title}"`,
            type: "comment_added",
            data: { taskId: task.id, projectId: task.column.projectId, commentId: comment.id },
        });
    }

    // Activity log
    if (task) {
        await prisma.activityLog.create({
            data: {
                projectId: task.column.projectId,
                userId: session.user.id,
                action: "commented",
                entityType: "task",
                entityId: task.id,
                details: JSON.stringify({
                    title: task.title,
                    mentions: mentionedIds,
                }),
            },
        });
    }

    return NextResponse.json(comment, { status: 201 });
}

export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "Comment ID required" }, { status: 400 });

    // Only allow deleting own comments
    const comment = await prisma.taskComment.findUnique({ where: { id } });
    if (!comment || comment.userId !== session.user.id) {
        return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    await prisma.taskComment.delete({ where: { id } });

    return NextResponse.json({ success: true });
}
