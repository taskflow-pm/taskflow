import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { sendEmail } from "@/lib/notifications";

export async function POST(req: Request) {
    try {
        const { email } = await req.json();

        if (!email) {
            return NextResponse.json({ error: "Email is required" }, { status: 400 });
        }

        const user = await prisma.user.findUnique({ where: { email } });

        if (!user) {
            // We return generic success even if user doesn't exist to prevent email enumeration
            return NextResponse.json({ success: true, message: "If this email exists in our system, a reset link was sent." });
        }

        // Generate token and expiry
        const token = crypto.randomBytes(32).toString("hex");
        const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

        await prisma.user.update({
            where: { id: user.id },
            data: { resetToken: token, resetTokenExpiry: expiry },
        });

        const appUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
        const resetUrl = `${appUrl}/reset-password?token=${token}`;

        // Send email
        await sendEmail(
            user.email,
            "Reset Your Password",
            `Hello ${user.name},<br><br>
            You requested a password reset. Click the link below to set a new password:<br><br>
            <a href="${resetUrl}">${resetUrl}</a><br><br>
            This link will expire in 1 hour.<br><br>
            If you did not request this, please ignore this email.`
        );

        return NextResponse.json({ success: true, message: "If this email exists in our system, a reset link was sent." });
    } catch (error) {
        console.error("Forgot password error:", error);
        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}
