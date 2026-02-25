import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET - List templates for a project
export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");

    if (!projectId) return NextResponse.json({ error: "projectId required" }, { status: 400 });

    const templates = await prisma.taskTemplate.findMany({
        where: { projectId },
        include: { checklistItems: { orderBy: { position: "asc" } } },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(templates);
}

// POST - Create a template OR create task from template
export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    // If "fromTemplateId" is provided, create a task from template
    if (body.fromTemplateId) {
        const template = await prisma.taskTemplate.findUnique({
            where: { id: body.fromTemplateId },
            include: { checklistItems: { orderBy: { position: "asc" } } },
        });

        if (!template) return NextResponse.json({ error: "Template not found" }, { status: 404 });

        const task = await prisma.task.create({
            data: {
                title: body.title || template.name,
                description: template.description,
                priority: template.priority,
                columnId: body.columnId,
                position: body.position || 0,
                status: "todo",
                createdBy: session.user.id,
                checklistItems: {
                    create: template.checklistItems.map((item) => ({
                        text: item.text,
                        position: item.position,
                    })),
                },
            },
            include: {
                checklistItems: true,
                assignee: { select: { id: true, name: true, email: true, avatar: true } },
                _count: { select: { comments: true, checklistItems: true, attachments: true } },
                labels: { include: { label: true } },
                attachments: true,
                dependsOn: { include: { dependsOn: { select: { id: true, title: true, isDone: true, status: true } } } },
                blockedBy: { include: { task: { select: { id: true, title: true, isDone: true, status: true } } } },
            },
        });

        return NextResponse.json(task);
    }

    // Otherwise create a new template
    const { projectId, name, description, priority, checklistItems } = body;

    if (!projectId || !name) {
        return NextResponse.json({ error: "projectId and name required" }, { status: 400 });
    }

    const template = await prisma.taskTemplate.create({
        data: {
            name,
            description: description || null,
            priority: priority || "medium",
            projectId,
            createdBy: session.user.id,
            checklistItems: {
                create: (checklistItems || []).map((item: { text: string }, i: number) => ({
                    text: item.text,
                    position: i,
                })),
            },
        },
        include: { checklistItems: { orderBy: { position: "asc" } } },
    });

    return NextResponse.json(template);
}

// DELETE - Delete a template
export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    await prisma.taskTemplate.delete({ where: { id } });

    return NextResponse.json({ success: true });
}
