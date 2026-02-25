import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendNotification } from "@/lib/notifications";

/**
 * GET /api/invites?token=xxx - Validate an invite token
 */
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) return NextResponse.json({ error: "Token required" }, { status: 400 });

    const invite = await prisma.projectInvite.findUnique({
        where: { token },
        include: { project: { select: { id: true, name: true, slug: true } } },
    });

    if (!invite) return NextResponse.json({ error: "Invalid invitation" }, { status: 404 });
    if (invite.accepted) return NextResponse.json({ error: "Invitation already used" }, { status: 400 });
    if (invite.expiresAt < new Date()) return NextResponse.json({ error: "Invitation expired" }, { status: 400 });

    return NextResponse.json({
        projectName: invite.project.name,
        email: invite.email,
        role: invite.role,
    });
}

/**
 * POST /api/invites - Accept an invite (called after registration or for existing users)
 */
export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { token } = await req.json();

    if (!token) return NextResponse.json({ error: "Token required" }, { status: 400 });

    const invite = await prisma.projectInvite.findUnique({
        where: { token },
        include: { project: { select: { id: true, name: true, slug: true } } },
    });

    if (!invite) return NextResponse.json({ error: "Invalid invitation" }, { status: 404 });
    if (invite.accepted) return NextResponse.json({ error: "Invitation already used" }, { status: 400 });
    if (invite.expiresAt < new Date()) return NextResponse.json({ error: "Invitation expired" }, { status: 400 });

    // Check if already a member
    const existing = await prisma.projectMember.findUnique({
        where: {
            projectId_userId: { projectId: invite.projectId, userId: session.user.id },
        },
    });

    if (!existing) {
        // Add user to project
        await prisma.projectMember.create({
            data: {
                projectId: invite.projectId,
                userId: session.user.id,
                role: invite.role,
            },
        });
    }

    // Mark invite as accepted
    await prisma.projectInvite.update({
        where: { id: invite.id },
        data: { accepted: true },
    });

    // Notify the user
    await sendNotification({
        userId: session.user.id,
        title: "Project Invitation Accepted",
        message: `You've joined "${invite.project.name}"`,
        type: "project_invite",
        data: {
            projectId: invite.projectId,
            slug: invite.project.slug,
            projectName: invite.project.name,
        },
    });

    return NextResponse.json({
        success: true,
        projectSlug: invite.project.slug,
        projectName: invite.project.name,
    });
}
