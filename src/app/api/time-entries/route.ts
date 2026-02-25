import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET - List time entries for a task
export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const taskId = searchParams.get("taskId");

    if (!taskId) return NextResponse.json({ error: "taskId required" }, { status: 400 });

    // Fetch entries and active timer in parallel
    const [entries, activeTimer] = await Promise.all([
        prisma.timeEntry.findMany({
            where: { taskId },
            include: { user: { select: { id: true, name: true, email: true } } },
            orderBy: { startTime: "desc" },
        }),
        prisma.timeEntry.findFirst({
            where: { taskId, userId: session.user.id, endTime: null },
        }),
    ]);

    return NextResponse.json({ entries, activeTimer });
}

// POST - Start timer / Log manual entry
export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { taskId, action, note, duration } = body;

    if (!taskId) return NextResponse.json({ error: "taskId required" }, { status: 400 });

    // START TIMER
    if (action === "start") {
        // Check if already running
        const existing = await prisma.timeEntry.findFirst({
            where: { taskId, userId: session.user.id, endTime: null },
        });
        if (existing) return NextResponse.json({ error: "Timer already running" }, { status: 400 });

        const entry = await prisma.timeEntry.create({
            data: { taskId, userId: session.user.id, note: note || null },
        });
        return NextResponse.json(entry);
    }

    // STOP TIMER
    if (action === "stop") {
        const running = await prisma.timeEntry.findFirst({
            where: { taskId, userId: session.user.id, endTime: null },
        });
        if (!running) return NextResponse.json({ error: "No running timer" }, { status: 400 });

        const endTime = new Date();
        const dur = Math.round((endTime.getTime() - new Date(running.startTime).getTime()) / 1000);

        const entry = await prisma.timeEntry.update({
            where: { id: running.id },
            data: { endTime, duration: dur },
        });
        return NextResponse.json(entry);
    }

    // MANUAL LOG
    if (action === "log") {
        if (!duration) return NextResponse.json({ error: "duration required for manual log" }, { status: 400 });
        const entry = await prisma.timeEntry.create({
            data: {
                taskId,
                userId: session.user.id,
                startTime: new Date(),
                endTime: new Date(),
                duration: parseInt(duration),
                note: note || null,
            },
        });
        return NextResponse.json(entry);
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}

// DELETE - Delete a time entry
export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    await prisma.timeEntry.delete({ where: { id } });
    return NextResponse.json({ success: true });
}
