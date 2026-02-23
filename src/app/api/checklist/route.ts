import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { taskId, text } = await req.json();

    if (!taskId || !text?.trim()) {
        return NextResponse.json({ error: "Task ID and text are required" }, { status: 400 });
    }

    const maxPos = await prisma.checklistItem.aggregate({
        where: { taskId },
        _max: { position: true },
    });

    const item = await prisma.checklistItem.create({
        data: {
            taskId,
            text: text.trim(),
            position: (maxPos._max.position ?? -1) + 1,
        },
    });

    return NextResponse.json(item, { status: 201 });
}

export async function PUT(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id, text, checked } = await req.json();

    if (!id) return NextResponse.json({ error: "Item ID required" }, { status: 400 });

    const item = await prisma.checklistItem.update({
        where: { id },
        data: {
            ...(text !== undefined && { text: text.trim() }),
            ...(checked !== undefined && { checked }),
        },
    });

    return NextResponse.json(item);
}

export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "Item ID required" }, { status: 400 });

    await prisma.checklistItem.delete({ where: { id } });

    return NextResponse.json({ success: true });
}
