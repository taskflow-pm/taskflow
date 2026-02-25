import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
        const { subscription } = await req.json();

        if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
            return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
        }

        // Upsert - update if endpoint exists, create otherwise
        await prisma.pushSubscription.upsert({
            where: { endpoint: subscription.endpoint },
            update: {
                p256dh: subscription.keys.p256dh,
                auth: subscription.keys.auth,
                userId: session.user.id,
            },
            create: {
                userId: session.user.id,
                endpoint: subscription.endpoint,
                p256dh: subscription.keys.p256dh,
                auth: subscription.keys.auth,
            },
        });

        // Enable push in notification settings
        await prisma.notificationSettings.upsert({
            where: { userId: session.user.id },
            update: { pushEnabled: true },
            create: {
                userId: session.user.id,
                pushEnabled: true,
                emailEnabled: false,
                emailAddress: session.user.email || null,
            },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Push subscription error:", error);
        return NextResponse.json({ error: "Failed to save subscription" }, { status: 500 });
    }
}

export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
        const { endpoint } = await req.json();

        if (endpoint) {
            await prisma.pushSubscription.deleteMany({
                where: { userId: session.user.id, endpoint },
            });
        } else {
            // Delete all subscriptions for user
            await prisma.pushSubscription.deleteMany({
                where: { userId: session.user.id },
            });
        }

        // Disable push if no subscriptions remain
        const remaining = await prisma.pushSubscription.count({
            where: { userId: session.user.id },
        });

        if (remaining === 0) {
            await prisma.notificationSettings.updateMany({
                where: { userId: session.user.id },
                data: { pushEnabled: false },
            });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Push unsubscription error:", error);
        return NextResponse.json({ error: "Failed to remove subscription" }, { status: 500 });
    }
}
