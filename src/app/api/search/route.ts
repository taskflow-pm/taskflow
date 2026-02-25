import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();

    if (!q || q.length < 2) return NextResponse.json({ projects: [], tasks: [], members: [] });

    const userId = session.user.id;

    // Run all 3 searches in parallel
    const [projects, tasks, members] = await Promise.all([
        prisma.project.findMany({
            where: {
                AND: [
                    { OR: [{ ownerId: userId }, { members: { some: { userId } } }] },
                    { OR: [{ name: { contains: q } }, { description: { contains: q } }] },
                ],
            },
            select: { id: true, name: true, slug: true, status: true },
            take: 5,
        }),
        prisma.task.findMany({
            where: {
                AND: [
                    { column: { project: { OR: [{ ownerId: userId }, { members: { some: { userId } } }] } } },
                    { OR: [{ title: { contains: q } }, { description: { contains: q } }] },
                ],
            },
            select: {
                id: true, title: true, status: true, priority: true,
                column: { select: { name: true, project: { select: { slug: true, name: true } } } },
            },
            take: 8,
        }),
        prisma.user.findMany({
            where: { OR: [{ name: { contains: q } }, { email: { contains: q } }] },
            select: { id: true, name: true, email: true },
            take: 5,
        }),
    ]);

    return NextResponse.json({ projects, tasks, members });
}
