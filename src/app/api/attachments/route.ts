import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
    region: "auto",
    endpoint: process.env.R2_ENDPOINT!,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
});

const BUCKET = process.env.R2_BUCKET || "taskflow";
const PUBLIC_URL = process.env.R2_PUBLIC_URL; // optional custom domain

function getPublicUrl(key: string) {
    if (PUBLIC_URL) return `${PUBLIC_URL}/${key}`;
    // Fallback: use the R2 endpoint directly (works if bucket has public access)
    return `${process.env.R2_ENDPOINT}/${BUCKET}/${key}`;
}

// GET — list attachments for a task
export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const taskId = searchParams.get("taskId");
    if (!taskId) return NextResponse.json({ error: "taskId required" }, { status: 400 });

    const attachments = await prisma.attachment.findMany({
        where: { taskId },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(attachments);
}

// POST — upload file attachment to R2
export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const taskId = formData.get("taskId") as string;

    if (!file || !taskId) {
        return NextResponse.json({ error: "File and taskId required" }, { status: 400 });
    }

    // Max 10MB
    if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 400 });
    }

    try {
        const ext = file.name.substring(file.name.lastIndexOf("."));
        const key = `attachments/${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;

        const buffer = Buffer.from(await file.arrayBuffer());

        await s3.send(new PutObjectCommand({
            Bucket: BUCKET,
            Key: key,
            Body: buffer,
            ContentType: file.type || "application/octet-stream",
        }));

        const url = getPublicUrl(key);

        const attachment = await prisma.attachment.create({
            data: {
                taskId,
                filename: file.name,
                url,
                size: file.size,
                mimeType: file.type || "application/octet-stream",
                uploadedBy: session.user.id,
            },
        });

        return NextResponse.json(attachment, { status: 201 });
    } catch (err) {
        console.error("R2 upload error:", err);
        return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
    }
}

// DELETE — remove attachment from R2 and database
export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Attachment ID required" }, { status: 400 });

    try {
        const attachment = await prisma.attachment.findUnique({ where: { id } });
        if (!attachment) return NextResponse.json({ error: "Not found" }, { status: 404 });

        // Extract R2 key from the stored URL
        const url = attachment.url;
        const key = url.includes("/attachments/")
            ? "attachments/" + url.split("/attachments/")[1]
            : null;

        if (key) {
            await s3.send(new DeleteObjectCommand({
                Bucket: BUCKET,
                Key: key,
            }));
        }

        await prisma.attachment.delete({ where: { id } });
        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("Delete attachment error:", err);
        return NextResponse.json({ error: "Failed to delete attachment" }, { status: 500 });
    }
}
