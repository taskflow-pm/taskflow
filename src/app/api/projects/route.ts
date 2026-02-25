import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { nanoid } from "nanoid";

export async function GET() {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const projects = await prisma.project.findMany({
        where: {
            OR: [
                { ownerId: session.user.id },
                { members: { some: { userId: session.user.id } } },
            ],
        },
        include: {
            _count: { select: { columns: true, members: true } },
            members: { where: { userId: session.user.id }, select: { role: true } },
            category: { select: { id: true, name: true, color: true } },
        },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(projects);
}

export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
        const { name, description, status, categoryId, startDate, dueDate } = await req.json();

        if (!name?.trim()) {
            return NextResponse.json({ error: "Project name is required" }, { status: 400 });
        }

        // Generate unique slug
        const baseSlug = name.toLowerCase().trim()
            .replace(/[^a-z0-9\s-]/g, "")
            .replace(/\s+/g, "-")
            .replace(/-+/g, "-")
            .replace(/^-|-$/g, "");
        const slug = `${baseSlug}-${nanoid(4)}`;

        const project = await prisma.project.create({
            data: {
                name: name.trim(),
                description: description || null,
                slug,
                ownerId: session.user.id,
                status: status || "planning",
                categoryId: categoryId && categoryId !== "none" ? categoryId : null,
                startDate: startDate ? new Date(startDate) : null,
                dueDate: dueDate ? new Date(dueDate) : null,
                columns: {
                    create: [
                        { name: "To Do", position: 0 },
                        { name: "In Progress", position: 1 },
                        { name: "Review", position: 2 },
                        { name: "Done", position: 3 },
                    ],
                },
                members: {
                    create: { userId: session.user.id, role: "owner" },
                },
            },
        });

        // Log activity
        await prisma.activityLog.create({
            data: {
                projectId: project.id,
                userId: session.user.id,
                action: "created",
                entityType: "project",
                entityId: project.id,
                details: JSON.stringify({ name: project.name }),
            },
        });

        return NextResponse.json(project, { status: 201 });
    } catch (error) {
        console.error("Project creation error:", error);
        return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
    }
}
