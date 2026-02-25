import { prisma } from "@/lib/prisma";
import nodemailer from "nodemailer";
import webpush from "web-push";
import {
    taskAssignedEmail,
    dueDateReminderEmail,
    commentNotificationEmail,
    projectInviteEmail,
    platformInviteEmail,
} from "@/lib/email-templates";

// ============ VAPID Setup ============
const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY;

if (VAPID_PUBLIC && VAPID_PRIVATE) {
    webpush.setVapidDetails(
        `mailto:${process.env.SMTP_USER || "noreply@taskflow.app"}`,
        VAPID_PUBLIC,
        VAPID_PRIVATE
    );
}

// ============ Types ============
interface NotifyParams {
    userId: string;
    title: string;
    message: string;
    type: string;
    data?: Record<string, unknown>;
}

interface EmailContent {
    subject: string;
    html: string;
}

// ============ Core Notification Dispatcher ============

/**
 * Creates an in-app notification and dispatches email/webhook/push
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

    const appUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    // 3. Send beautiful email if enabled
    if (settings.emailEnabled && settings.emailAddress) {
        const emailContent = buildEmailForType(type, {
            ...data,
            recipientName: settings.user.name,
            recipientEmail: settings.emailAddress,
            appUrl,
        });

        if (emailContent) {
            sendEmailHtml(settings.emailAddress, emailContent.subject, emailContent.html).catch((err) =>
                console.error("[Email Notification Error]", err)
            );
        } else {
            // Fallback to simple email for unknown types
            sendEmailSimple(settings.emailAddress, title, message).catch((err) =>
                console.error("[Email Notification Error]", err)
            );
        }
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

    // 5. Send browser push if enabled
    if (settings.pushEnabled) {
        sendPushNotification(userId, {
            title,
            body: message,
            icon: "/icons/icon-192.png",
            badge: "/icons/badge-72.png",
            tag: type,
            data: { url: buildNotificationUrl(type, data, appUrl) },
        }).catch((err) => console.error("[Push Notification Error]", err));
    }

    return notification;
}

// ============ Email Template Builder ============

function buildEmailForType(
    type: string,
    ctx: Record<string, unknown>
): EmailContent | null {
    const appUrl = (ctx.appUrl as string) || "http://localhost:3000";

    switch (type) {
        case "task_assigned": {
            const taskUrl = `${appUrl}/dashboard/projects`;
            return taskAssignedEmail({
                assigneeName: (ctx.recipientName as string) || "there",
                taskTitle: (ctx.taskTitle as string) || "Untitled Task",
                projectName: (ctx.projectName as string) || "Project",
                assignedByName: (ctx.assignedByName as string) || "Someone",
                priority: ctx.priority as string | undefined,
                dueDate: ctx.dueDate as string | undefined,
                taskUrl,
            });
        }
        case "due_date_reminder":
        case "task_overdue": {
            const taskUrl = `${appUrl}/dashboard/projects`;
            return dueDateReminderEmail({
                userName: (ctx.recipientName as string) || "there",
                taskTitle: (ctx.taskTitle as string) || "Untitled Task",
                projectName: (ctx.projectName as string) || "Project",
                dueDate: (ctx.dueDate as string) || "soon",
                isOverdue: type === "task_overdue",
                taskUrl,
            });
        }
        case "mention":
        case "comment_added": {
            const taskUrl = `${appUrl}/dashboard/projects`;
            return commentNotificationEmail({
                recipientName: (ctx.recipientName as string) || "there",
                commenterName: (ctx.mentionedByName as string) || (ctx.commenterName as string) || "Someone",
                taskTitle: (ctx.taskTitle as string) || "a task",
                projectName: (ctx.projectName as string) || "Project",
                commentPreview: (ctx.commentPreview as string) || "Left a comment",
                isMention: type === "mention",
                taskUrl,
            });
        }
        case "project_invite": {
            const slug = ctx.slug as string;
            const projectUrl = slug
                ? `${appUrl}/dashboard/projects/${slug}`
                : `${appUrl}/dashboard/projects`;
            return projectInviteEmail({
                inviteeName: (ctx.recipientName as string) || "there",
                projectName: (ctx.projectName as string) || "a project",
                invitedByName: (ctx.invitedByName as string) || "Someone",
                role: (ctx.role as string) || "member",
                projectUrl,
            });
        }
        default:
            return null;
    }
}

function buildNotificationUrl(
    type: string,
    data: Record<string, unknown> | undefined,
    appUrl: string
): string {
    if (!data) return `${appUrl}/dashboard/notifications`;
    const slug = data.slug as string | undefined;
    if (slug) return `${appUrl}/dashboard/projects/${slug}`;
    return `${appUrl}/dashboard/notifications`;
}

// ============ Email Sending ============

function createTransporter() {
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = parseInt(process.env.SMTP_PORT || "587");
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (!smtpHost || !smtpUser || !smtpPass) return null;

    return nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
    });
}

/**
 * Send a fully styled HTML email (used by template system)
 */
async function sendEmailHtml(to: string, subject: string, html: string) {
    const transporter = createTransporter();
    if (!transporter) {
        console.log("[Email] SMTP not configured. Skipping email to:", to);
        return;
    }

    const smtpFrom = process.env.SMTP_FROM || "TaskFlow <noreply@taskflow.app>";

    await transporter.sendMail({ from: smtpFrom, to, subject: `[TaskFlow] ${subject}`, html });
    console.log("[Email] Sent to:", to);
}

/**
 * Send a simple plain-text style email (fallback for unknown types)
 */
async function sendEmailSimple(to: string, subject: string, body: string) {
    const transporter = createTransporter();
    if (!transporter) {
        console.log("[Email] SMTP not configured. Skipping email to:", to);
        return;
    }

    const smtpFrom = process.env.SMTP_FROM || "TaskFlow <noreply@taskflow.app>";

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
 * Public sendEmail for use by forgot-password and direct callers.
 * Now uses beautiful template when called with HTML content.
 */
export async function sendEmail(to: string, subject: string, body: string) {
    return sendEmailHtml(to, subject, `
    <div style="font-family: -apple-system, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #6366f1; margin-bottom: 4px;">${subject}</h2>
      <p style="color: #555; font-size: 14px;">${body}</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
      <p style="color: #999; font-size: 12px;">From TaskFlow — Project Management</p>
    </div>
  `);
}

/**
 * Send a fully templated email directly (for invite emails to non-users)
 */
export async function sendTemplatedEmail(to: string, content: EmailContent) {
    return sendEmailHtml(to, content.subject, content.html);
}

// ============ Webhook ============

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

// ============ Browser Push ============

async function sendPushNotification(
    userId: string,
    payload: {
        title: string;
        body: string;
        icon?: string;
        badge?: string;
        tag?: string;
        data?: Record<string, unknown>;
    }
) {
    if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
        console.log("[Push] VAPID keys not configured. Skipping push for:", userId);
        return;
    }

    const subscriptions = await prisma.pushSubscription.findMany({
        where: { userId },
    });

    if (subscriptions.length === 0) return;

    const pushPayload = JSON.stringify(payload);

    for (const sub of subscriptions) {
        try {
            await webpush.sendNotification(
                {
                    endpoint: sub.endpoint,
                    keys: { p256dh: sub.p256dh, auth: sub.auth },
                },
                pushPayload
            );
            console.log("[Push] Sent to subscription:", sub.id);
        } catch (err: unknown) {
            const statusCode = (err as { statusCode?: number })?.statusCode;
            // 410 Gone or 404 = subscription expired, clean up
            if (statusCode === 410 || statusCode === 404) {
                await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
                console.log("[Push] Removed expired subscription:", sub.id);
            } else {
                console.error("[Push] Failed for subscription:", sub.id, err);
            }
        }
    }
}
