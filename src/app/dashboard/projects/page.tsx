"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FolderKanban, Users, Plus, ArrowRight, MoreVertical, Pencil, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { RichTextEditor } from "@/components/ui/rich-text-editor";

interface Category {
    id: string;
    name: string;
    color: string;
}

interface Project {
    id: string;
    name: string;
    description: string | null;
    slug: string;
    status: string;
    categoryId: string | null;
    startDate: string | null;
    dueDate: string | null;
    createdAt: string;
    _count: { columns: number; members: number };
    members: { role: string }[];
}

/** Strip HTML tags for plain-text previews */
function stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
}

const statusOptions = [
    { value: "planning", label: "Planning", color: "#6366f1" },
    { value: "in_progress", label: "In Progress", color: "#f59e0b" },
    { value: "on_hold", label: "On Hold", color: "#ef4444" },
    { value: "completed", label: "Completed", color: "#10b981" },
];

export default function ProjectsPage() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);

    // Edit state
    const [editProject, setEditProject] = useState<Project | null>(null);
    const [editName, setEditName] = useState("");
    const [editDesc, setEditDesc] = useState("");
    const [editStatus, setEditStatus] = useState("planning");
    const [editCategoryId, setEditCategoryId] = useState("none");
    const [editStartDate, setEditStartDate] = useState("");
    const [editDueDate, setEditDueDate] = useState("");
    const [saving, setSaving] = useState(false);

    // Delete state
    const [deleteProject, setDeleteProject] = useState<Project | null>(null);
    const [deleting, setDeleting] = useState(false);

    const fetchProjects = () => {
        fetch("/api/projects")
            .then((r) => r.json())
            .then((data) => setProjects(Array.isArray(data) ? data : []))
            .catch(() => { })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchProjects();
        fetch("/api/categories").then(r => r.json()).then(d => setCategories(Array.isArray(d) ? d : [])).catch(() => {});
    }, []);

    const openEdit = (project: Project) => {
        setEditProject(project);
        setEditName(project.name);
        setEditDesc(project.description || "");
        setEditStatus(project.status || "planning");
        setEditCategoryId(project.categoryId || "none");
        setEditStartDate(project.startDate ? project.startDate.split("T")[0] : "");
        setEditDueDate(project.dueDate ? project.dueDate.split("T")[0] : "");
    };

    const handleUpdate = async () => {
        if (!editProject || !editName.trim()) return;
        setSaving(true);
        try {
            const res = await fetch(`/api/projects/${editProject.slug}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: editName.trim(),
                    description: editDesc,
                    status: editStatus,
                    categoryId: editCategoryId === "none" ? null : editCategoryId,
                    startDate: editStartDate || null,
                    dueDate: editDueDate || null,
                }),
            });
            if (!res.ok) throw new Error();
            toast.success("Project updated");
            setEditProject(null);
            fetchProjects();
        } catch {
            toast.error("Failed to update project");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteProject) return;
        setDeleting(true);
        try {
            const res = await fetch(`/api/projects/${deleteProject.slug}`, { method: "DELETE" });
            if (!res.ok) throw new Error();
            toast.success("Project deleted");
            setDeleteProject(null);
            fetchProjects();
        } catch {
            toast.error("Failed to delete project");
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Projects</h1>
                    <p className="text-muted-foreground">All your projects in one place</p>
                </div>
                <Button asChild>
                    <Link href="/dashboard/projects/new">
                        <Plus className="h-4 w-4 mr-1" /> New Project
                    </Link>
                </Button>
            </div>

            {projects.length === 0 ? (
                <Card className="text-center py-12 bg-card/50 border-border/50">
                    <CardContent>
                        <FolderKanban className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                        <CardTitle className="mb-2 text-lg">No projects yet</CardTitle>
                        <CardDescription className="mb-4">Create your first project to get started</CardDescription>
                        <Button asChild>
                            <Link href="/dashboard/projects/new"><Plus className="h-4 w-4 mr-2" /> Create Project</Link>
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {projects.map((project) => (
                        <Card key={project.id} className="bg-card/50 border-border/50 hover:border-primary/30 hover:bg-card/80 group h-full relative">
                            {/* Dropdown menu */}
                            <div className="absolute top-3 right-3 z-10">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => openEdit(project)}>
                                            <Pencil className="h-3.5 w-3.5 mr-2" /> Edit
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={() => setDeleteProject(project)} className="text-destructive focus:text-destructive">
                                            <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            <Link href={`/dashboard/projects/${project.slug}`}>
                                <CardHeader className="pb-3 pr-10">
                                    <div className="flex items-start justify-between">
                                        <CardTitle className="text-base group-hover:text-primary transition-colors">
                                            {project.name}
                                        </CardTitle>
                                        <Badge variant="secondary" className="text-xs capitalize">
                                            {project.members[0]?.role || "member"}
                                        </Badge>
                                    </div>
                                    <CardDescription className="line-clamp-2 text-xs">
                                        {project.description ? stripHtml(project.description) : "No description"}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="pt-0">
                                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                                        <div className="flex items-center gap-3">
                                            <span className="flex items-center gap-1">
                                                <Users className="h-3 w-3" /> {project._count.members}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <FolderKanban className="h-3 w-3" /> {project._count.columns} cols
                                            </span>
                                            {project.status && (
                                                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                                    {project.status.replace("_", " ")}
                                                </Badge>
                                            )}
                                        </div>
                                        <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                </CardContent>
                            </Link>
                        </Card>
                    ))}
                </div>
            )}

            {/* Edit Project Dialog — matches Create Project page fields */}
            <Dialog open={!!editProject} onOpenChange={(open) => !open && setEditProject(null)}>
                <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Edit Project</DialogTitle>
                        <DialogDescription>Update your project details</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label>Project Name *</Label>
                            <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Project name" />
                        </div>

                        {/* Status & Category */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select value={editStatus} onValueChange={setEditStatus}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {statusOptions.map(s => (
                                            <SelectItem key={s.value} value={s.value}>
                                                <span className="flex items-center gap-2">
                                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                                                    {s.label}
                                                </span>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select value={editCategoryId} onValueChange={setEditCategoryId}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">No Category</SelectItem>
                                        {categories.map(c => (
                                            <SelectItem key={c.id} value={c.id}>
                                                <span className="flex items-center gap-2">
                                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                                                    {c.name}
                                                </span>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Start & Due Date */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Start Date</Label>
                                <Input type="date" value={editStartDate} onChange={(e) => setEditStartDate(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label>Due Date</Label>
                                <Input type="date" value={editDueDate} onChange={(e) => setEditDueDate(e.target.value)} />
                            </div>
                        </div>

                        {/* Rich Text Description */}
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <RichTextEditor
                                content={editDesc}
                                onChange={setEditDesc}
                                placeholder="Describe your project..."
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditProject(null)}>Cancel</Button>
                        <Button onClick={handleUpdate} disabled={saving || !editName.trim()}>
                            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                            Save Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation */}
            <AlertDialog open={!!deleteProject} onOpenChange={(open) => !open && setDeleteProject(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete &quot;{deleteProject?.name}&quot;?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the project, all its tasks, columns, comments, and attachments. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            {deleting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                            Delete Project
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
