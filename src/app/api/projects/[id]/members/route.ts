import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendNotification, sendTemplatedEmail } from "@/lib/notifications";
import { platformInviteEmail } from "@/lib/email-templates";
import crypto from "crypto";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const project = await prisma.project.findFirst({ where: { slug: id } });
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const [members, pendingInvites] = await Promise.all([
        prisma.projectMember.findMany({
            where: { projectId: project.id },
            include: {
                user: { select: { id: true, name: true, email: true, avatar: true } },
            },
            orderBy: { createdAt: "asc" },
        }),
        prisma.projectInvite.findMany({
            where: { projectId: project.id, accepted: false },
            select: { id: true, email: true, role: true, createdAt: true },
            orderBy: { createdAt: "asc" },
        }),
    ]);

    return NextResponse.json({ members, pendingInvites });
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

    // ============ USER EXISTS — Add directly ============
    if (user) {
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

        // Send notification through unified system (email + webhook + push)
        await sendNotification({
            userId: user.id,
            title: "Project Invitation",
            message: `You've been added to "${project.name}" by ${session.user.name}`,
            type: "project_invite",
            data: {
                projectId: project.id,
                slug: project.slug,
                projectName: project.name,
                invitedByName: session.user.name,
                role: role || "member",
            },
        });

        return NextResponse.json(member, { status: 201 });
    }

    // ============ USER NOT FOUND — Send invite email ============
    const trimmedEmail = email.trim().toLowerCase();

    // Check if invite already exists
    const existingInvite = await prisma.projectInvite.findUnique({
        where: { projectId_email: { projectId: project.id, email: trimmedEmail } },
    });

    if (existingInvite && !existingInvite.accepted) {
        return NextResponse.json({
            message: "Invitation already sent to this email",
            invited: true,
        }, { status: 200 });
    }

    // Generate invite token
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await prisma.projectInvite.upsert({
        where: { projectId_email: { projectId: project.id, email: trimmedEmail } },
        update: { token, expiresAt, accepted: false, role: role || "member" },
        create: {
            projectId: project.id,
            email: trimmedEmail,
            role: role || "member",
            token,
            expiresAt,
        },
    });

    // Send invitation email to join the platform
    const appUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const signupUrl = `${appUrl}/signup?invite=${token}&email=${encodeURIComponent(trimmedEmail)}`;

    const emailContent = platformInviteEmail({
        email: trimmedEmail,
        projectName: project.name,
        invitedByName: session.user.name || "A team member",
        role: role || "member",
        signupUrl,
    });

    try {
        await sendTemplatedEmail(trimmedEmail, emailContent);
    } catch (err) {
        console.error("[Invite Email Error]", err);
    }

    return NextResponse.json({
        message: `User not found. Invitation email sent to ${trimmedEmail}`,
        invited: true,
        email: trimmedEmail,
    }, { status: 200 });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const inviteId = searchParams.get("inviteId");

    const project = await prisma.project.findFirst({ where: { slug: id, ownerId: session.user.id } });
    if (!project) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

    // Cancel a pending invite
    if (inviteId) {
        await prisma.projectInvite.deleteMany({
            where: { id: inviteId, projectId: project.id },
        });
        return NextResponse.json({ success: true });
    }

    if (!userId) return NextResponse.json({ error: "User ID or Invite ID required" }, { status: 400 });

    if (userId === session.user.id) {
        return NextResponse.json({ error: "Cannot remove yourself as owner" }, { status: 400 });
    }

    await prisma.projectMember.deleteMany({
        where: { projectId: project.id, userId },
    });

    return NextResponse.json({ success: true });
}
