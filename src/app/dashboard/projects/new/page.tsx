"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { RichTextEditor } from "@/components/ui/rich-text-editor";

interface Category {
    id: string;
    name: string;
    color: string;
}

const PROJECT_STATUSES = [
    { value: "planning", label: "📋 Planning", color: "text-blue-400" },
    { value: "in_progress", label: "🚀 In Progress", color: "text-amber-400" },
    { value: "on_hold", label: "⏸️ On Hold", color: "text-orange-400" },
    { value: "completed", label: "✅ Completed", color: "text-green-400" },
];

export default function NewProjectPage() {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [status, setStatus] = useState("planning");
    const [categoryId, setCategoryId] = useState("none");
    const [startDate, setStartDate] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [categories, setCategories] = useState<Category[]>([]);
    const [creating, setCreating] = useState(false);
    const router = useRouter();

    useEffect(() => {
        fetch("/api/categories")
            .then((r) => r.json())
            .then((data) => setCategories(Array.isArray(data) ? data : []))
            .catch(() => { });
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;

        setCreating(true);
        try {
            const res = await fetch("/api/projects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name,
                    description,
                    status,
                    categoryId: categoryId === "none" ? null : categoryId,
                    startDate: startDate || null,
                    dueDate: dueDate || null,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                toast.error(data.error || "Failed to create project");
                return;
            }

            toast.success("Project created!");
            router.push(`/dashboard/projects/${data.slug}`);
        } catch {
            toast.error("Something went wrong");
        } finally {
            setCreating(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto">
            <div className="mb-6">
                <Button variant="ghost" size="sm" asChild className="mb-4">
                    <Link href="/dashboard">
                        <ArrowLeft className="h-4 w-4 mr-1" /> Back
                    </Link>
                </Button>
                <h1 className="text-2xl font-bold">Create New Project</h1>
                <p className="text-muted-foreground">Set up a new Kanban project with columns: To Do, In Progress, Review, Done</p>
            </div>

            <Card className="bg-card/50 border-border/50">
                <CardHeader>
                    <CardTitle className="text-lg">Project Details</CardTitle>
                    <CardDescription>Fill in the details for your new project</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Name */}
                        <div className="space-y-2">
                            <Label htmlFor="name">Project Name *</Label>
                            <Input
                                id="name"
                                placeholder="My Awesome Project"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                className="bg-background/50"
                            />
                        </div>

                        {/* Status & Category */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select value={status} onValueChange={setStatus}>
                                    <SelectTrigger className="bg-background/50">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {PROJECT_STATUSES.map((s) => (
                                            <SelectItem key={s.value} value={s.value}>
                                                {s.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select value={categoryId} onValueChange={setCategoryId}>
                                    <SelectTrigger className="bg-background/50">
                                        <SelectValue placeholder="Select category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">No Category</SelectItem>
                                        {categories.map((c) => (
                                            <SelectItem key={c.id} value={c.id}>
                                                <span className="flex items-center gap-2">
                                                    <span
                                                        className="w-2 h-2 rounded-full inline-block"
                                                        style={{ backgroundColor: c.color }}
                                                    />
                                                    {c.name}
                                                </span>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {categories.length === 0 && (
                                    <p className="text-xs text-muted-foreground">
                                        No categories yet.{" "}
                                        <Link href="/dashboard/settings" className="text-primary hover:underline">
                                            Add in Settings
                                        </Link>
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Dates */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Start Date</Label>
                                <Input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="bg-background/50"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Due Date</Label>
                                <Input
                                    type="date"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    className="bg-background/50"
                                />
                            </div>
                        </div>

                        {/* Description - Rich Text */}
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <RichTextEditor
                                content={description}
                                onChange={setDescription}
                                placeholder="Describe your project... Use formatting, lists, and more"
                            />
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3 pt-2">
                            <Button type="submit" disabled={creating || !name.trim()} className="flex-1">
                                {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Create Project
                            </Button>
                            <Button variant="outline" type="button" asChild>
                                <Link href="/dashboard">Cancel</Link>
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
