import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let settings = await prisma.notificationSettings.findUnique({
        where: { userId: session.user.id },
    });

    // Auto-create with email + push enabled by default
    if (!settings) {
        settings = await prisma.notificationSettings.create({
            data: {
                userId: session.user.id,
                emailEnabled: true,
                emailAddress: session.user.email || null,
                pushEnabled: true,
            },
        });
    }

    return NextResponse.json(settings);
}

export async function PUT(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { emailEnabled, emailAddress, webhookEnabled, webhookUrl, pushEnabled } = await req.json();

    const settings = await prisma.notificationSettings.upsert({
        where: { userId: session.user.id },
        update: {
            ...(emailEnabled !== undefined && { emailEnabled }),
            ...(emailAddress !== undefined && { emailAddress: emailAddress || null }),
            ...(webhookEnabled !== undefined && { webhookEnabled }),
            ...(webhookUrl !== undefined && { webhookUrl: webhookUrl || null }),
            ...(pushEnabled !== undefined && { pushEnabled }),
        },
        create: {
            userId: session.user.id,
            emailEnabled: emailEnabled ?? true,
            emailAddress: emailAddress || session.user.email || null,
            webhookEnabled: webhookEnabled ?? false,
            webhookUrl: webhookUrl || null,
            pushEnabled: pushEnabled ?? true,
        },
    });

    return NextResponse.json(settings);
}
