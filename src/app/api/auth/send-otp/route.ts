import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTemplatedEmail } from "@/lib/notifications";
import { otpVerificationEmail } from "@/lib/email-templates";

export async function POST(req: Request) {
    try {
        const { email } = await req.json();

        if (!email?.trim()) {
            return NextResponse.json({ error: "Email is required" }, { status: 400 });
        }

        const trimmedEmail = email.trim().toLowerCase();

        // Check if email is already registered
        const existing = await prisma.user.findUnique({ where: { email: trimmedEmail } });
        if (existing) {
            return NextResponse.json({ error: "Email already registered" }, { status: 400 });
        }

        // Generate 6-digit OTP
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        // Upsert verification code (replace existing if any)
        await prisma.verificationCode.upsert({
            where: { email: trimmedEmail },
            update: { code, expiresAt },
            create: { email: trimmedEmail, code, expiresAt },
        });

        // Send OTP email
        const emailContent = otpVerificationEmail({ email: trimmedEmail, code });
        await sendTemplatedEmail(trimmedEmail, emailContent);

        return NextResponse.json({ message: "Verification code sent" });
    } catch (error) {
        console.error("[Send OTP Error]", error);
        return NextResponse.json({ error: "Failed to send verification code" }, { status: 500 });
    }
}
