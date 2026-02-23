import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET — list labels for a project
export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    if (!projectId) return NextResponse.json({ error: "projectId required" }, { status: 400 });

    const labels = await prisma.label.findMany({
        where: { projectId },
        include: { _count: { select: { tasks: true } } },
        orderBy: { name: "asc" },
    });

    return NextResponse.json(labels);
}

// POST — create label or toggle label on task
export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { projectId, name, color, taskId, labelId } = await req.json();

    // Toggle label on task
    if (taskId && labelId) {
        const existing = await prisma.taskLabel.findUnique({
            where: { taskId_labelId: { taskId, labelId } },
        });
        if (existing) {
            await prisma.taskLabel.delete({ where: { id: existing.id } });
            return NextResponse.json({ attached: false });
        }
        await prisma.taskLabel.create({ data: { taskId, labelId } });
        return NextResponse.json({ attached: true });
    }

    // Create new label
    if (!projectId || !name?.trim()) {
        return NextResponse.json({ error: "projectId and name required" }, { status: 400 });
    }

    const label = await prisma.label.create({
        data: { projectId, name: name.trim(), color: color || "#6366f1" },
    });

    return NextResponse.json(label, { status: 201 });
}

// DELETE — delete label
export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Label ID required" }, { status: 400 });

    await prisma.label.delete({ where: { id } });
    return NextResponse.json({ success: true });
}
