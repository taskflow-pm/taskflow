import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET — list dependencies for a task
export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const taskId = searchParams.get("taskId");
    if (!taskId) return NextResponse.json({ error: "taskId required" }, { status: 400 });

    const [dependsOn, blockedBy] = await Promise.all([
        prisma.taskDependency.findMany({
            where: { taskId },
            include: { dependsOn: { select: { id: true, title: true, status: true, isDone: true } } },
        }),
        prisma.taskDependency.findMany({
            where: { dependsOnId: taskId },
            include: { task: { select: { id: true, title: true, status: true, isDone: true } } },
        }),
    ]);

    return NextResponse.json({ dependsOn, blockedBy });
}

// POST — add dependency
export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { taskId, dependsOnId, type } = await req.json();

    if (!taskId || !dependsOnId) {
        return NextResponse.json({ error: "taskId and dependsOnId required" }, { status: 400 });
    }

    if (taskId === dependsOnId) {
        return NextResponse.json({ error: "A task cannot depend on itself" }, { status: 400 });
    }

    // Check for circular dependency
    const reverse = await prisma.taskDependency.findUnique({
        where: { taskId_dependsOnId: { taskId: dependsOnId, dependsOnId: taskId } },
    });
    if (reverse) {
        return NextResponse.json({ error: "Circular dependency detected" }, { status: 400 });
    }

    const dep = await prisma.taskDependency.create({
        data: { taskId, dependsOnId, type: type || "blocked_by" },
        include: { dependsOn: { select: { id: true, title: true, status: true, isDone: true } } },
    });

    return NextResponse.json(dep, { status: 201 });
}

// DELETE — remove dependency
export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Dependency ID required" }, { status: 400 });

    await prisma.taskDependency.delete({ where: { id } });
    return NextResponse.json({ success: true });
}
