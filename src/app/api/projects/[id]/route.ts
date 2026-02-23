import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const project = await prisma.project.findFirst({
        where: {
            slug: id,
            OR: [
                { ownerId: session.user.id },
                { members: { some: { userId: session.user.id } } },
            ],
        },
        include: {
            category: { select: { id: true, name: true, color: true } },
            labels: { orderBy: { name: "asc" } },
            columns: {
                orderBy: { position: "asc" },
                include: {
                    tasks: {
                        orderBy: { position: "asc" },
                        include: {
                            assignee: { select: { id: true, name: true, email: true, avatar: true } },
                            _count: { select: { comments: true, checklistItems: true, attachments: true } },
                            checklistItems: { orderBy: { position: "asc" } },
                            labels: { include: { label: true } },
                            attachments: { orderBy: { createdAt: "desc" } },
                            dependsOn: { include: { dependsOn: { select: { id: true, title: true, isDone: true, status: true } } } },
                            blockedBy: { include: { task: { select: { id: true, title: true, isDone: true, status: true } } } },
                        },
                    },
                },
            },
            members: {
                include: {
                    user: { select: { id: true, name: true, email: true, avatar: true } },
                },
            },
            owner: { select: { id: true, name: true, email: true } },
        },
    });

    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    return NextResponse.json(project);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();

    const project = await prisma.project.findFirst({
        where: { slug: id, ownerId: session.user.id },
    });

    if (!project) return NextResponse.json({ error: "Not found or not authorized" }, { status: 404 });

    const updateData: Record<string, unknown> = {};
    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.description !== undefined) updateData.description = body.description || null;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.categoryId !== undefined) updateData.categoryId = body.categoryId || null;
    if (body.startDate !== undefined) updateData.startDate = body.startDate ? new Date(body.startDate) : null;
    if (body.dueDate !== undefined) updateData.dueDate = body.dueDate ? new Date(body.dueDate) : null;

    const updated = await prisma.project.update({
        where: { id: project.id },
        data: updateData,
    });

    return NextResponse.json(updated);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const project = await prisma.project.findFirst({
        where: { slug: id, ownerId: session.user.id },
    });

    if (!project) return NextResponse.json({ error: "Not found or not authorized" }, { status: 404 });

    await prisma.project.delete({ where: { id: project.id } });

    return NextResponse.json({ success: true });
}
