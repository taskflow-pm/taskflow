import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const bookmarks = await prisma.bookmark.findMany({
        where: { userId: session.user.id },
        include: {
            project: {
                select: {
                    id: true, name: true, slug: true, status: true, description: true,
                    owner: { select: { id: true, name: true } },
                    category: { select: { id: true, name: true, color: true } },
                    _count: { select: { columns: true, members: true } },
                },
            },
        },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(bookmarks);
}

export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { projectId } = await req.json();

    if (!projectId) return NextResponse.json({ error: "Project ID required" }, { status: 400 });

    // Toggle: if exists, delete; otherwise create
    const existing = await prisma.bookmark.findUnique({
        where: { userId_projectId: { userId: session.user.id, projectId } },
    });

    if (existing) {
        await prisma.bookmark.delete({ where: { id: existing.id } });
        return NextResponse.json({ bookmarked: false });
    }

    await prisma.bookmark.create({
        data: { userId: session.user.id, projectId },
    });

    return NextResponse.json({ bookmarked: true }, { status: 201 });
}
