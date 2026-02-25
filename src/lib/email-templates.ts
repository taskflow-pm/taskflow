/**
 * Beautiful HTML email templates for TaskFlow notifications.
 * All templates are inline-styled for maximum email client compatibility.
 */

const BRAND_COLOR = "#6366f1";
const BRAND_GRADIENT = "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)";
const TEXT_COLOR = "#1a1a2e";
const TEXT_MUTED = "#6b7280";
const BG_COLOR = "#f8fafc";
const CARD_BG = "#ffffff";
const BORDER_COLOR = "#e5e7eb";

function baseLayout(content: string, preheader?: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TaskFlow</title>
</head>
<body style="margin:0;padding:0;background-color:${BG_COLOR};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${preheader}</div>` : ""}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${BG_COLOR};">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
          <!-- Logo Header -->
          <tr>
            <td align="center" style="padding-bottom:32px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background:${BRAND_GRADIENT};border-radius:12px;padding:10px 14px;">
                    <span style="color:#ffffff;font-size:20px;font-weight:700;letter-spacing:-0.5px;">TaskFlow</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Main Card -->
          <tr>
            <td style="background-color:${CARD_BG};border-radius:16px;border:1px solid ${BORDER_COLOR};box-shadow:0 1px 3px rgba(0,0,0,0.06);">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  ${content}
                </tr>
              </table>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td align="center" style="padding-top:24px;">
              <p style="margin:0;font-size:12px;color:${TEXT_MUTED};line-height:1.6;">
                This email was sent by <strong style="color:${TEXT_COLOR};">TaskFlow</strong> — Project Management
              </p>
              <p style="margin:4px 0 0;font-size:11px;color:#9ca3af;">
                If you didn't expect this email, you can safely ignore it.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function iconBadge(emoji: string, bgColor: string): string {
    return `<td style="width:48px;vertical-align:top;">
    <div style="width:48px;height:48px;border-radius:12px;background-color:${bgColor};text-align:center;line-height:48px;font-size:22px;">
      ${emoji}
    </div>
  </td>`;
}

function ctaButton(text: string, url: string, color: string = BRAND_COLOR): string {
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
    <tr>
      <td style="background-color:${color};border-radius:10px;">
        <a href="${url}" target="_blank" style="display:inline-block;padding:12px 28px;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;letter-spacing:0.3px;">
          ${text}
        </a>
      </td>
    </tr>
  </table>`;
}

// ============ EMAIL TEMPLATES ============

export function taskAssignedEmail(data: {
    assigneeName: string;
    taskTitle: string;
    projectName: string;
    assignedByName: string;
    priority?: string;
    dueDate?: string;
    taskUrl: string;
}): { subject: string; html: string } {
    const priorityColors: Record<string, string> = {
        critical: "#ef4444",
        high: "#f97316",
        medium: "#eab308",
        low: "#22c55e",
    };
    const priorityColor = priorityColors[data.priority || "medium"] || "#eab308";

    return {
        subject: `You've been assigned to "${data.taskTitle}"`,
        html: baseLayout(`
      <td style="padding:32px 32px 28px;">
        <!-- Icon + Title -->
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
          <tr>
            ${iconBadge("📋", "#eef2ff")}
            <td style="padding-left:16px;vertical-align:middle;">
              <p style="margin:0;font-size:18px;font-weight:700;color:${TEXT_COLOR};">Task Assigned to You</p>
              <p style="margin:4px 0 0;font-size:13px;color:${TEXT_MUTED};">in ${data.projectName}</p>
            </td>
          </tr>
        </table>

        <!-- Task Card -->
        <div style="margin:24px 0;padding:20px;border-radius:12px;background-color:#f8fafc;border:1px solid ${BORDER_COLOR};">
          <p style="margin:0;font-size:16px;font-weight:600;color:${TEXT_COLOR};">${data.taskTitle}</p>
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:12px;">
            <tr>
              <td style="padding-right:20px;">
                <p style="margin:0;font-size:11px;color:${TEXT_MUTED};text-transform:uppercase;letter-spacing:0.5px;">Assigned by</p>
                <p style="margin:2px 0 0;font-size:13px;color:${TEXT_COLOR};font-weight:500;">${data.assignedByName}</p>
              </td>
              <td style="padding-right:20px;">
                <p style="margin:0;font-size:11px;color:${TEXT_MUTED};text-transform:uppercase;letter-spacing:0.5px;">Priority</p>
                <p style="margin:2px 0 0;font-size:13px;font-weight:600;color:${priorityColor};text-transform:capitalize;">${data.priority || "Medium"}</p>
              </td>
              ${data.dueDate ? `<td>
                <p style="margin:0;font-size:11px;color:${TEXT_MUTED};text-transform:uppercase;letter-spacing:0.5px;">Due Date</p>
                <p style="margin:2px 0 0;font-size:13px;color:${TEXT_COLOR};font-weight:500;">${data.dueDate}</p>
              </td>` : ""}
            </tr>
          </table>
        </div>

        <!-- CTA -->
        <div style="text-align:center;">
          ${ctaButton("View Task", data.taskUrl)}
        </div>
      </td>
    `, `${data.assignedByName} assigned you to "${data.taskTitle}" in ${data.projectName}`),
    };
}

export function dueDateReminderEmail(data: {
    userName: string;
    taskTitle: string;
    projectName: string;
    dueDate: string;
    isOverdue: boolean;
    taskUrl: string;
}): { subject: string; html: string } {
    const emoji = data.isOverdue ? "🔴" : "⏰";
    const badgeBg = data.isOverdue ? "#fef2f2" : "#fffbeb";
    const statusText = data.isOverdue ? "Overdue" : "Due Soon";
    const statusColor = data.isOverdue ? "#ef4444" : "#f59e0b";

    return {
        subject: data.isOverdue
            ? `Overdue: "${data.taskTitle}" was due ${data.dueDate}`
            : `Reminder: "${data.taskTitle}" is due ${data.dueDate}`,
        html: baseLayout(`
      <td style="padding:32px 32px 28px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
          <tr>
            ${iconBadge(emoji, badgeBg)}
            <td style="padding-left:16px;vertical-align:middle;">
              <p style="margin:0;font-size:18px;font-weight:700;color:${TEXT_COLOR};">Task ${statusText}</p>
              <p style="margin:4px 0 0;font-size:13px;color:${TEXT_MUTED};">${data.projectName}</p>
            </td>
          </tr>
        </table>

        <div style="margin:24px 0;padding:20px;border-radius:12px;background-color:${badgeBg};border:1px solid ${data.isOverdue ? "#fecaca" : "#fde68a"};">
          <p style="margin:0;font-size:16px;font-weight:600;color:${TEXT_COLOR};">${data.taskTitle}</p>
          <p style="margin:8px 0 0;font-size:13px;">
            <span style="color:${statusColor};font-weight:600;">${statusText}</span>
            <span style="color:${TEXT_MUTED};"> — ${data.dueDate}</span>
          </p>
        </div>

        <div style="text-align:center;">
          ${ctaButton("View Task", data.taskUrl)}
        </div>
      </td>
    `, `${statusText}: "${data.taskTitle}" — ${data.dueDate}`),
    };
}

export function commentNotificationEmail(data: {
    recipientName: string;
    commenterName: string;
    taskTitle: string;
    projectName: string;
    commentPreview: string;
    isMention: boolean;
    taskUrl: string;
}): { subject: string; html: string } {
    const title = data.isMention ? "You were mentioned" : "New comment on your task";
    const emoji = data.isMention ? "💬" : "🗨️";

    return {
        subject: data.isMention
            ? `${data.commenterName} mentioned you in "${data.taskTitle}"`
            : `${data.commenterName} commented on "${data.taskTitle}"`,
        html: baseLayout(`
      <td style="padding:32px 32px 28px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
          <tr>
            ${iconBadge(emoji, "#f0fdf4")}
            <td style="padding-left:16px;vertical-align:middle;">
              <p style="margin:0;font-size:18px;font-weight:700;color:${TEXT_COLOR};">${title}</p>
              <p style="margin:4px 0 0;font-size:13px;color:${TEXT_MUTED};">${data.taskTitle} · ${data.projectName}</p>
            </td>
          </tr>
        </table>

        <!-- Comment Preview -->
        <div style="margin:24px 0;padding:16px 20px;border-radius:12px;background-color:#f8fafc;border-left:4px solid ${BRAND_COLOR};">
          <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:${TEXT_COLOR};">${data.commenterName}</p>
          <p style="margin:0;font-size:14px;color:${TEXT_MUTED};line-height:1.5;">${data.commentPreview}</p>
        </div>

        <div style="text-align:center;">
          ${ctaButton("View Comment", data.taskUrl)}
        </div>
      </td>
    `, `${data.commenterName}: "${data.commentPreview.substring(0, 80)}..."`),
    };
}

export function projectInviteEmail(data: {
    inviteeName: string;
    projectName: string;
    invitedByName: string;
    role: string;
    projectUrl: string;
}): { subject: string; html: string } {
    return {
        subject: `You've been added to "${data.projectName}"`,
        html: baseLayout(`
      <td style="padding:32px 32px 28px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
          <tr>
            ${iconBadge("🎉", "#faf5ff")}
            <td style="padding-left:16px;vertical-align:middle;">
              <p style="margin:0;font-size:18px;font-weight:700;color:${TEXT_COLOR};">You're In!</p>
              <p style="margin:4px 0 0;font-size:13px;color:${TEXT_MUTED};">You've been added to a project</p>
            </td>
          </tr>
        </table>

        <div style="margin:24px 0;padding:20px;border-radius:12px;background-color:#faf5ff;border:1px solid #e9d5ff;">
          <p style="margin:0;font-size:16px;font-weight:600;color:${TEXT_COLOR};">${data.projectName}</p>
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:12px;">
            <tr>
              <td style="padding-right:20px;">
                <p style="margin:0;font-size:11px;color:${TEXT_MUTED};text-transform:uppercase;letter-spacing:0.5px;">Invited by</p>
                <p style="margin:2px 0 0;font-size:13px;color:${TEXT_COLOR};font-weight:500;">${data.invitedByName}</p>
              </td>
              <td>
                <p style="margin:0;font-size:11px;color:${TEXT_MUTED};text-transform:uppercase;letter-spacing:0.5px;">Your role</p>
                <p style="margin:2px 0 0;font-size:13px;color:${BRAND_COLOR};font-weight:600;text-transform:capitalize;">${data.role}</p>
              </td>
            </tr>
          </table>
        </div>

        <div style="text-align:center;">
          ${ctaButton("Open Project", data.projectUrl)}
        </div>
      </td>
    `, `${data.invitedByName} added you to "${data.projectName}" as ${data.role}`),
    };
}

export function platformInviteEmail(data: {
    email: string;
    projectName: string;
    invitedByName: string;
    role: string;
    signupUrl: string;
}): { subject: string; html: string } {
    return {
        subject: `${data.invitedByName} invited you to join "${data.projectName}" on TaskFlow`,
        html: baseLayout(`
      <td style="padding:32px 32px 28px;">
        <!-- Welcome Header -->
        <div style="text-align:center;margin-bottom:24px;">
          <p style="margin:0;font-size:40px;line-height:1;">👋</p>
          <p style="margin:12px 0 0;font-size:22px;font-weight:700;color:${TEXT_COLOR};">You're Invited!</p>
          <p style="margin:8px 0 0;font-size:14px;color:${TEXT_MUTED};line-height:1.5;">
            <strong style="color:${TEXT_COLOR};">${data.invitedByName}</strong> wants you to collaborate on a project
          </p>
        </div>

        <!-- Project Card -->
        <div style="margin:24px 0;padding:20px;border-radius:12px;background:linear-gradient(135deg, #eef2ff 0%, #faf5ff 100%);border:1px solid #e0e7ff;">
          <p style="margin:0;font-size:11px;color:${TEXT_MUTED};text-transform:uppercase;letter-spacing:0.5px;">Project</p>
          <p style="margin:4px 0 0;font-size:18px;font-weight:700;color:${TEXT_COLOR};">${data.projectName}</p>
          <p style="margin:8px 0 0;font-size:13px;color:${BRAND_COLOR};font-weight:500;">Role: ${data.role}</p>
        </div>

        <!-- What is TaskFlow -->
        <div style="margin:20px 0;padding:16px 20px;border-radius:12px;background-color:#f8fafc;border:1px solid ${BORDER_COLOR};">
          <p style="margin:0 0 8px;font-size:14px;font-weight:600;color:${TEXT_COLOR};">What is TaskFlow?</p>
          <p style="margin:0;font-size:13px;color:${TEXT_MUTED};line-height:1.6;">
            TaskFlow is a modern project management tool with kanban boards, task tracking, real-time collaboration, and more. Create your free account to get started.
          </p>
        </div>

        <!-- CTA -->
        <div style="text-align:center;margin-top:24px;">
          ${ctaButton("Join TaskFlow & Start Collaborating", data.signupUrl)}
          <p style="margin:12px 0 0;font-size:12px;color:${TEXT_MUTED};">
            Free to join · No credit card required
          </p>
        </div>
      </td>
    `, `${data.invitedByName} invited you to join "${data.projectName}" on TaskFlow — Create your free account to collaborate`),
    };
}

export function otpVerificationEmail(data: {
    email: string;
    code: string;
}): { subject: string; html: string } {
    return {
        subject: `${data.code} is your TaskFlow verification code`,
        html: baseLayout(`
      <td style="padding:32px 32px 28px;">
        <div style="text-align:center;margin-bottom:24px;">
          <p style="margin:0;font-size:40px;line-height:1;">🔒</p>
          <p style="margin:12px 0 0;font-size:22px;font-weight:700;color:${TEXT_COLOR};">Verify Your Email</p>
          <p style="margin:8px 0 0;font-size:14px;color:${TEXT_MUTED};line-height:1.5;">
            Enter this code to complete your registration
          </p>
        </div>

        <!-- OTP Code Box -->
        <div style="margin:24px 0;text-align:center;">
          <div style="display:inline-block;padding:16px 32px 16px 40px;border-radius:12px;background-color:#f0f0ff;border:2px dashed ${BRAND_COLOR};letter-spacing:8px;font-size:32px;font-weight:700;color:${BRAND_COLOR};font-family:'Courier New',monospace;">${data.code}</div>
        </div>

        <div style="text-align:center;">
          <p style="margin:0;font-size:13px;color:${TEXT_MUTED};line-height:1.6;">
            This code expires in <strong style="color:${TEXT_COLOR};">10 minutes</strong>.
          </p>
          <p style="margin:8px 0 0;font-size:12px;color:#9ca3af;">
            If you didn't request this, you can safely ignore this email.
          </p>
        </div>
      </td>
    `, `Your TaskFlow verification code is ${data.code}`),
    };
}

export function passwordResetEmail(data: {
    userName: string;
    resetUrl: string;
}): { subject: string; html: string } {
    return {
        subject: "Reset Your Password",
        html: baseLayout(`
      <td style="padding:32px 32px 28px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
          <tr>
            ${iconBadge("🔐", "#fef3c7")}
            <td style="padding-left:16px;vertical-align:middle;">
              <p style="margin:0;font-size:18px;font-weight:700;color:${TEXT_COLOR};">Password Reset</p>
              <p style="margin:4px 0 0;font-size:13px;color:${TEXT_MUTED};">We received a reset request</p>
            </td>
          </tr>
        </table>

        <div style="margin:24px 0;">
          <p style="margin:0;font-size:14px;color:${TEXT_MUTED};line-height:1.6;">
            Hello <strong style="color:${TEXT_COLOR};">${data.userName}</strong>,
          </p>
          <p style="margin:8px 0 0;font-size:14px;color:${TEXT_MUTED};line-height:1.6;">
            Click the button below to set a new password. This link will expire in <strong style="color:${TEXT_COLOR};">1 hour</strong>.
          </p>
        </div>

        <div style="text-align:center;">
          ${ctaButton("Reset Password", data.resetUrl)}
        </div>

        <p style="margin:20px 0 0;font-size:12px;color:#9ca3af;text-align:center;">
          If you didn't request a password reset, please ignore this email.
        </p>
      </td>
    `, "Reset your TaskFlow password — this link expires in 1 hour"),
    };
}
