import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;

    if (id === session.user.id) {
        return NextResponse.json({ error: "Cannot ban yourself" }, { status: 400 });
    }

    try {
        const user = await prisma.user.findUnique({ where: { id }, select: { isBanned: true } });
        if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

        const updated = await prisma.user.update({
            where: { id },
            data: {
                isBanned: !user.isBanned,
                bannedAt: user.isBanned ? null : new Date(),
            },
            select: { id: true, isBanned: true, bannedAt: true },
        });

        return NextResponse.json(updated);
    } catch (error) {
        console.error("Ban toggle error:", error);
        return NextResponse.json({ error: "Failed to update ban status" }, { status: 500 });
    }
}
