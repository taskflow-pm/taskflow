import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// GET — fetch current user profile
export async function GET() {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            createdAt: true,
            _count: {
                select: {
                    projects: true,
                    assignedTasks: true,
                    taskComments: true,
                },
            },
        },
    });

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    return NextResponse.json(user);
}

// PUT — update user profile (name) or change password
export async function PUT(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { action } = body;

    // Update profile (name)
    if (action === "update-profile") {
        const { name } = body;
        if (!name?.trim()) {
            return NextResponse.json({ error: "Name is required" }, { status: 400 });
        }

        const user = await prisma.user.update({
            where: { id: session.user.id },
            data: { name: name.trim() },
            select: { id: true, name: true, email: true, avatar: true },
        });

        return NextResponse.json(user);
    }

    // Change password
    if (action === "change-password") {
        const { currentPassword, newPassword } = body;

        if (!currentPassword || !newPassword) {
            return NextResponse.json({ error: "Current and new password are required" }, { status: 400 });
        }

        if (newPassword.length < 6) {
            return NextResponse.json({ error: "New password must be at least 6 characters" }, { status: 400 });
        }

        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { password: true },
        });

        if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

        const isValid = await bcrypt.compare(currentPassword, user.password);
        if (!isValid) {
            return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);
        await prisma.user.update({
            where: { id: session.user.id },
            data: { password: hashedPassword },
        });

        return NextResponse.json({ success: true, message: "Password changed successfully" });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}

// DELETE — delete user account
export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const confirm = searchParams.get("confirm");

    if (confirm !== "true") {
        return NextResponse.json({ error: "Confirmation required" }, { status: 400 });
    }

    // Delete user — cascading deletes handle related records
    await prisma.user.delete({ where: { id: session.user.id } });

    return NextResponse.json({ success: true });
}
