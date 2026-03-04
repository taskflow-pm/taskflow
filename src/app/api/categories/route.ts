import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_CATEGORIES = [
    { name: "Web Development", color: "#6366f1" },
    { name: "App Development", color: "#8b5cf6" },
    { name: "UI/UX Design", color: "#ec4899" },
    { name: "Marketing", color: "#f59e0b" },
    { name: "DevOps", color: "#10b981" },
    { name: "Research", color: "#06b6d4" },
    { name: "Other", color: "#64748b" },
];

export async function GET() {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let categories = await prisma.category.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "asc" },
        include: { _count: { select: { projects: true } } },
    });

    // Auto-initialize default categories for new users
    if (categories.length === 0) {
        await prisma.category.createMany({
            data: DEFAULT_CATEGORIES.map((c) => ({
                name: c.name,
                color: c.color,
                userId: session.user.id as string,
                isDefault: true,
            })),
        });
        categories = await prisma.category.findMany({
            where: { userId: session.user.id },
            orderBy: { createdAt: "asc" },
            include: { _count: { select: { projects: true } } },
        });
    }

    return NextResponse.json(categories);
}

export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { name, color, initDefaults } = await req.json();

    // Initialize default categories
    if (initDefaults) {
        const userId = session.user.id as string;

        const existing = await prisma.category.findMany({
            where: { userId },
        });

        if (existing.length > 0) {
            return NextResponse.json({ error: "Categories already exist" }, { status: 400 });
        }

        const created = await prisma.category.createMany({
            data: DEFAULT_CATEGORIES.map((c) => ({
                name: c.name,
                color: c.color,
                userId,
                isDefault: true,
            })),
        });

        const categories = await prisma.category.findMany({
            where: { userId: session.user.id },
            orderBy: { createdAt: "asc" },
            include: { _count: { select: { projects: true } } },
        });

        return NextResponse.json(categories, { status: 201 });
    }

    if (!name?.trim()) {
        return NextResponse.json({ error: "Category name is required" }, { status: 400 });
    }

    try {
        const category = await prisma.category.create({
            data: {
                name: name.trim(),
                color: color || "#6366f1",
                userId: session.user.id,
            },
            include: { _count: { select: { projects: true } } },
        });

        return NextResponse.json(category, { status: 201 });
    } catch {
        return NextResponse.json({ error: "Category already exists" }, { status: 400 });
    }
}

export async function PUT(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id, name, color } = await req.json();

    if (!id) return NextResponse.json({ error: "Category ID required" }, { status: 400 });

    const category = await prisma.category.update({
        where: { id, userId: session.user.id },
        data: {
            ...(name?.trim() && { name: name.trim() }),
            ...(color && { color }),
        },
        include: { _count: { select: { projects: true } } },
    });

    return NextResponse.json(category);
}

export async function DELETE(req: Request) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "Category ID required" }, { status: 400 });

    await prisma.category.delete({ where: { id, userId: session.user.id } });

    return NextResponse.json({ success: true });
}
