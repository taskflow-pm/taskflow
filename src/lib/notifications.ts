import { prisma } from "@/lib/prisma";
import nodemailer from "nodemailer";

interface NotifyParams {
    userId: string;
    title: string;
    message: string;
    type: string;
    data?: Record<string, unknown>;
}

/**
 * Creates an in-app notification and dispatches email/webhook
 * based on the user's notification settings.
 */
export async function sendNotification({ userId, title, message, type, data }: NotifyParams) {
    // 1. Create in-app notification
    const notification = await prisma.notification.create({
        data: {
            userId,
            title,
            message,
            type,
            data: data ? JSON.stringify(data) : null,
        },
    });

    // 2. Check notification settings
    const settings = await prisma.notificationSettings.findUnique({
        where: { userId },
        include: { user: { select: { email: true, name: true } } },
    });

    if (!settings) return notification;

    // 3. Send email if enabled
    if (settings.emailEnabled && settings.emailAddress) {
        sendEmail(settings.emailAddress, title, message).catch((err) =>
            console.error("[Email Notification Error]", err)
        );
    }

    // 4. Send webhook if enabled
    if (settings.webhookEnabled && settings.webhookUrl) {
        sendWebhook(settings.webhookUrl, {
            event: type,
            title,
            message,
            userId,
            timestamp: new Date().toISOString(),
            data,
        }).catch((err) => console.error("[Webhook Notification Error]", err));
    }

    return notification;
}

/**
 * Send email notification via SMTP
 */
export async function sendEmail(to: string, subject: string, body: string) {
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = parseInt(process.env.SMTP_PORT || "587");
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpFrom = process.env.SMTP_FROM || "TaskFlow <noreply@taskflow.app>";

    if (!smtpHost || !smtpUser || !smtpPass) {
        console.log("[Email] SMTP not configured. Skipping email to:", to);
        console.log("[Email] To enable, set SMTP_HOST, SMTP_USER, SMTP_PASS in .env");
        return;
    }

    const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
        from: smtpFrom,
        to,
        subject: `[TaskFlow] ${subject}`,
        html: `
      <div style="font-family: -apple-system, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #6366f1; margin-bottom: 4px;">${subject}</h2>
        <p style="color: #555; font-size: 14px;">${body}</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #999; font-size: 12px;">From TaskFlow — Project Management</p>
      </div>
    `,
    });

    console.log("[Email] Sent to:", to);
}

/**
 * Send webhook notification via HTTP POST
 */
async function sendWebhook(url: string, payload: Record<string, unknown>) {
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        console.error(`[Webhook] Failed (${res.status}):`, url);
    } else {
        console.log("[Webhook] Sent to:", url);
    }
}
