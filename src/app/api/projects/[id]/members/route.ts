import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const members = await prisma.projectMember.findMany({
        where: { project: { slug: id } },
        include: {
            user: { select: { id: true, name: true, email: true, avatar: true } },
        },
        orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(members);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const { email, role } = await req.json();

    if (!email?.trim()) return NextResponse.json({ error: "Email is required" }, { status: 400 });

    // Verify requester is owner/admin
    const project = await prisma.project.findFirst({
        where: { slug: id },
        include: { members: { where: { userId: session.user.id } } },
    });

    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const requesterRole = project.members[0]?.role;
    if (requesterRole !== "owner" && requesterRole !== "admin") {
        return NextResponse.json({ error: "Not authorized to add members" }, { status: 403 });
    }

    // Find user by email
    const user = await prisma.user.findUnique({ where: { email: email.trim() } });
    if (!user) return NextResponse.json({ error: "User not found. They need to sign up first." }, { status: 404 });

    // Check if already a member
    const existing = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: project.id, userId: user.id } },
    });
    if (existing) return NextResponse.json({ error: "User is already a member" }, { status: 400 });

    const member = await prisma.projectMember.create({
        data: {
            projectId: project.id,
            userId: user.id,
            role: role || "member",
        },
        include: {
            user: { select: { id: true, name: true, email: true, avatar: true } },
        },
    });

    // Notify the invited user
    await prisma.notification.create({
        data: {
            userId: user.id,
            title: "Project Invitation",
            message: `You've been added to "${project.name}"`,
            type: "project_invite",
            data: JSON.stringify({ projectId: project.id, slug: project.slug }),
        },
    });

    return NextResponse.json(member, { status: 201 });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) return NextResponse.json({ error: "User ID required" }, { status: 400 });

    const project = await prisma.project.findFirst({ where: { slug: id, ownerId: session.user.id } });
    if (!project) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

    if (userId === session.user.id) {
        return NextResponse.json({ error: "Cannot remove yourself as owner" }, { status: 400 });
    }

    await prisma.projectMember.deleteMany({
        where: { projectId: project.id, userId },
    });

    return NextResponse.json({ success: true });
}
