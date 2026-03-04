"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
    Plus, Trash2, MessageSquare, Calendar, ArrowLeft,
    Users, Loader2, GripVertical, Star,
    CheckSquare, Square, X, Pin, Columns3, List, Table2, Mail, Clock
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { RichTextEditor, RichTextDisplay } from "@/components/ui/rich-text-editor";
import { CommentSection } from "@/components/comments";
import { Separator } from "@/components/ui/separator";
import { TaskLabels, TaskAttachments, TaskDependencies } from "@/components/task-extras";
import { TimeTracker } from "@/components/time-tracker";

// ---- Types ----
interface Member {
    id: string;
    role: string;
    user: { id: string; name: string; email: string; avatar: string | null };
}

interface ChecklistItemType {
    id: string;
    text: string;
    checked: boolean;
    position: number;
}

interface LabelType {
    id: string;
    name: string;
    color: string;
}

interface AttachmentType {
    id: string;
    filename: string;
    url: string;
    size: number;
    mimeType: string;
    uploadedBy: string | null;
    createdAt: string;
}

interface TaskDependencyType {
    id: string;
    dependsOnId: string;
    type: string;
    dependsOn: { id: string; title: string; isDone: boolean; status: string };
}

interface BlockedByType {
    id: string;
    taskId: string;
    type: string;
    task: { id: string; title: string; isDone: boolean; status: string };
}

interface TaskType {
    id: string;
    title: string;
    description: string | null;
    columnId: string;
    position: number;
    priority: string;
    status: string;
    dueDate: string | null;
    isDone: boolean;
    isPinned: boolean;
    assignedTo: string | null;
    assignee: { id: string; name: string; email: string; avatar: string | null } | null;
    _count: { comments: number; checklistItems: number; attachments: number };
    checklistItems: ChecklistItemType[];
    labels: { label: LabelType }[];
    attachments: AttachmentType[];
    dependsOn: TaskDependencyType[];
    blockedBy: BlockedByType[];
}

interface ColumnType {
    id: string;
    name: string;
    position: number;
    tasks: TaskType[];
}

interface ProjectType {
    id: string;
    name: string;
    description: string | null;
    slug: string;
    ownerId: string;
    status: string;
    columns: ColumnType[];
    members: Member[];
    owner: { id: string; name: string; email: string };
    category: { id: string; name: string; color: string } | null;
    labels: LabelType[];
    startDate: string | null;
    dueDate: string | null;
}

interface PendingInvite {
    id: string;
    email: string;
    role: string;
    createdAt: string;
}

// Column name -> default task status mapping
const COLUMN_STATUS_MAP: Record<string, string> = {
    "To Do": "todo",
    "In Progress": "in_progress",
    "Review": "review",
    "Done": "done",
};

const TASK_STATUSES = [
    { value: "todo", label: "To Do" },
    { value: "in_progress", label: "In Progress" },
    { value: "review", label: "Review" },
    { value: "done", label: "Done" },
];

const priorityColors: Record<string, string> = {
    low: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    medium: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    high: "bg-red-500/10 text-red-400 border-red-500/20",
};

const statusColors: Record<string, string> = {
    todo: "bg-slate-500/10 text-slate-400 border-slate-500/20",
    in_progress: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    review: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    done: "bg-green-500/10 text-green-400 border-green-500/20",
};

export default function ProjectPage() {
    const params = useParams();
    const router = useRouter();
    const { data: session } = useSession();

    // SWR for project data
    const { data: project, isLoading, mutate } = useSWR<ProjectType>(
        params.slug ? `/api/projects/${params.slug}` : null,
        fetcher,
        {
            revalidateOnFocus: false,
            onError: () => router.push("/dashboard"),
        }
    );

    const [taskDialogOpen, setTaskDialogOpen] = useState(false);
    const [memberDialogOpen, setMemberDialogOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<TaskType | null>(null);
    const [selectedColumnId, setSelectedColumnId] = useState("");
    const [starred, setStarred] = useState(false);
    const [boardView, setBoardView] = useState<"kanban" | "list" | "table">("kanban");
    const [descExpanded, setDescExpanded] = useState(false);

    // Task form
    const [taskTitle, setTaskTitle] = useState("");
    const [taskDesc, setTaskDesc] = useState("");
    const [taskPriority, setTaskPriority] = useState("medium");
    const [taskStatus, setTaskStatus] = useState("todo");
    const [taskDueDate, setTaskDueDate] = useState("");
    const [taskAssignee, setTaskAssignee] = useState("unassigned");
    const [saving, setSaving] = useState(false);

    // Checklist
    const [checklistItems, setChecklistItems] = useState<ChecklistItemType[]>([]);
    const [newChecklistText, setNewChecklistText] = useState("");

    // Member form
    const [memberEmail, setMemberEmail] = useState("");
    const [addingMember, setAddingMember] = useState(false);
    const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);

    useEffect(() => {
        if (!project) return;
        fetch("/api/bookmarks").then(r => r.json()).then(data => {
            if (Array.isArray(data)) {
                setStarred(data.some((b: { project: { id: string } }) => b.project.id === project.id));
            }
        });
    }, [project?.id]);

    const toggleFavorite = async () => {
        if (!project) return;
        setStarred(prev => !prev); // Optimistic
        const res = await fetch("/api/bookmarks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ projectId: project.id }),
        });
        const data = await res.json();
        setStarred(data.bookmarked);
        toast.success(data.bookmarked ? "Added to favorites!" : "Removed from favorites");
    };

    const openNewTask = (columnId: string) => {
        const column = project?.columns.find(c => c.id === columnId);
        const defaultStatus = column ? (COLUMN_STATUS_MAP[column.name] || "todo") : "todo";

        setEditingTask(null);
        setSelectedColumnId(columnId);
        setTaskTitle("");
        setTaskDesc("");
        setTaskPriority("medium");
        setTaskStatus(defaultStatus);
        setTaskDueDate("");
        setTaskAssignee("unassigned");
        setChecklistItems([]);
        setNewChecklistText("");
        setTaskDialogOpen(true);
    };

    const openEditTask = (task: TaskType) => {
        setEditingTask(task);
        setSelectedColumnId(task.columnId);
        setTaskTitle(task.title);
        setTaskDesc(task.description || "");
        setTaskPriority(task.priority);
        setTaskStatus(task.status);
        setTaskDueDate(task.dueDate ? task.dueDate.split("T")[0] : "");
        setTaskAssignee(task.assignedTo || "unassigned");
        setChecklistItems(task.checklistItems || []);
        setNewChecklistText("");
        setTaskDialogOpen(true);
    };

    const handleSaveTask = async () => {
        if (!taskTitle.trim()) return;
        setSaving(true);

        try {
            if (editingTask) {
                // Optimistic update for edit
                const updatedFields = {
                    title: taskTitle,
                    description: taskDesc,
                    priority: taskPriority,
                    status: taskStatus,
                    dueDate: taskDueDate || null,
                    assignedTo: taskAssignee === "unassigned" ? null : taskAssignee || null,
                };

                mutate(
                    (current: ProjectType | undefined) => {
                        if (!current) return current;
                        return {
                            ...current,
                            columns: current.columns.map(col => ({
                                ...col,
                                tasks: col.tasks.map(t =>
                                    t.id === editingTask.id ? { ...t, ...updatedFields } : t
                                ),
                            })),
                        };
                    },
                    { revalidate: false }
                );

                const res = await fetch("/api/tasks", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        id: editingTask.id,
                        ...updatedFields,
                    }),
                });
                if (!res.ok) throw new Error();
                toast.success("Task updated");
                setTaskDialogOpen(false);
                mutate(); // Revalidate in background
            } else {
                const res = await fetch("/api/tasks", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: taskTitle,
                        description: taskDesc,
                        columnId: selectedColumnId,
                        priority: taskPriority,
                        status: taskStatus,
                        dueDate: taskDueDate || null,
                        assignedTo: taskAssignee === "unassigned" ? null : taskAssignee || null,
                    }),
                });
                if (!res.ok) throw new Error();
                const newTask = await res.json();

                // Add checklist items in parallel
                const newItems = checklistItems.filter(item => item.id.startsWith("temp-"));
                if (newItems.length > 0) {
                    await Promise.all(
                        newItems.map(item =>
                            fetch("/api/checklist", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ taskId: newTask.id, text: item.text }),
                            })
                        )
                    );
                }

                toast.success("Task created");
                setTaskDialogOpen(false);
                mutate();
                return;
            }
        } catch {
            toast.error("Failed to save task");
            mutate(); // Rollback
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteTask = async (taskId: string) => {
        // Optimistic: remove from UI
        mutate(
            (current: ProjectType | undefined) => {
                if (!current) return current;
                return {
                    ...current,
                    columns: current.columns.map(col => ({
                        ...col,
                        tasks: col.tasks.filter(t => t.id !== taskId),
                    })),
                };
            },
            { revalidate: false }
        );

        try {
            await fetch(`/api/tasks?id=${taskId}`, { method: "DELETE" });
            toast.success("Task deleted");
            mutate(); // Revalidate
        } catch {
            toast.error("Failed to delete task");
            mutate(); // Rollback
        }
    };

    const handleToggleDone = async (task: TaskType) => {
        // Optimistic
        mutate(
            (current: ProjectType | undefined) => {
                if (!current) return current;
                return {
                    ...current,
                    columns: current.columns.map(col => ({
                        ...col,
                        tasks: col.tasks.map(t =>
                            t.id === task.id ? { ...t, isDone: !task.isDone } : t
                        ),
                    })),
                };
            },
            { revalidate: false }
        );

        try {
            await fetch("/api/tasks", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: task.id, isDone: !task.isDone }),
            });
            mutate(); // Revalidate
        } catch {
            toast.error("Failed to update task");
            mutate(); // Rollback
        }
    };

    // ---- Checklist handlers ----
    const addChecklistItem = async () => {
        if (!newChecklistText.trim()) return;
        if (editingTask) {
            const res = await fetch("/api/checklist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ taskId: editingTask.id, text: newChecklistText }),
            });
            if (res.ok) {
                const item = await res.json();
                setChecklistItems([...checklistItems, item]);
            }
        } else {
            setChecklistItems([...checklistItems, {
                id: `temp-${Date.now()}`,
                text: newChecklistText.trim(),
                checked: false,
                position: checklistItems.length,
            }]);
        }
        setNewChecklistText("");
    };

    const toggleChecklistItem = async (item: ChecklistItemType) => {
        if (item.id.startsWith("temp-")) {
            setChecklistItems(checklistItems.map(i =>
                i.id === item.id ? { ...i, checked: !i.checked } : i
            ));
            return;
        }
        await fetch("/api/checklist", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: item.id, checked: !item.checked }),
        });
        setChecklistItems(checklistItems.map(i =>
            i.id === item.id ? { ...i, checked: !i.checked } : i
        ));
    };

    const deleteChecklistItem = async (item: ChecklistItemType) => {
        if (!item.id.startsWith("temp-")) {
            await fetch(`/api/checklist?id=${item.id}`, { method: "DELETE" });
        }
        setChecklistItems(checklistItems.filter(i => i.id !== item.id));
    };

    // ---- Member handlers ----
    const fetchInvites = useCallback(async () => {
        try {
            const res = await fetch(`/api/projects/${params.slug}/members`);
            if (res.ok) {
                const data = await res.json();
                if (data.pendingInvites) setPendingInvites(data.pendingInvites);
            }
        } catch { /* ignore */ }
    }, [params.slug]);

    useEffect(() => {
        if (memberDialogOpen) fetchInvites();
    }, [memberDialogOpen, fetchInvites]);

    const handleCancelInvite = async (inviteId: string) => {
        try {
            await fetch(`/api/projects/${params.slug}/members?inviteId=${inviteId}`, { method: "DELETE" });
            toast.success("Invite cancelled");
            fetchInvites();
        } catch {
            toast.error("Failed to cancel invite");
        }
    };

    const handleAddMember = async () => {
        if (!memberEmail.trim()) return;
        setAddingMember(true);
        try {
            const res = await fetch(`/api/projects/${params.slug}/members`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: memberEmail }),
            });
            const data = await res.json();
            if (!res.ok) { toast.error(data.error); return; }

            if (data.invited) {
                toast.success(data.message || "Invitation email sent!", {
                    description: `An invite was sent to ${data.email || memberEmail}`,
                    duration: 5000,
                });
                fetchInvites();
            } else {
                toast.success("Member added!");
                mutate();
            }
            setMemberEmail("");
        } catch {
            toast.error("Failed to add member");
        } finally {
            setAddingMember(false);
        }
    };

    const handleRemoveMember = async (userId: string) => {
        // Optimistic
        mutate(
            (current: ProjectType | undefined) => {
                if (!current) return current;
                return {
                    ...current,
                    members: current.members.filter(m => m.user.id !== userId),
                };
            },
            { revalidate: false }
        );

        try {
            await fetch(`/api/projects/${params.slug}/members?userId=${userId}`, { method: "DELETE" });
            toast.success("Member removed");
            mutate();
        } catch {
            toast.error("Failed to remove member");
            mutate();
        }
    };

    // ---- Drag and Drop ----
    const onDragEnd = async (result: DropResult) => {
        if (!result.destination || !project) return;

        const { source, destination } = result;

        // Optimistic update
        mutate(
            (current: ProjectType | undefined) => {
                if (!current) return current;
                const newColumns = current.columns.map(c => ({ ...c, tasks: [...c.tasks] }));

                const srcCol = newColumns.find(c => c.id === source.droppableId);
                const dstCol = newColumns.find(c => c.id === destination.droppableId);
                if (!srcCol || !dstCol) return current;

                const [movedTask] = srcCol.tasks.splice(source.index, 1);
                movedTask.columnId = destination.droppableId;

                const newStatus = COLUMN_STATUS_MAP[dstCol.name];
                if (newStatus) movedTask.status = newStatus;

                dstCol.tasks.splice(destination.index, 0, movedTask);
                dstCol.tasks.forEach((t, i) => { t.position = i; });
                if (srcCol.id !== dstCol.id) {
                    srcCol.tasks.forEach((t, i) => { t.position = i; });
                }

                return { ...current, columns: newColumns };
            },
            { revalidate: false }
        );

        const dstCol = project.columns.find(c => c.id === destination.droppableId);
        const srcCol = project.columns.find(c => c.id === source.droppableId);
        const movedTask = srcCol?.tasks[source.index];
        const newStatus = dstCol ? COLUMN_STATUS_MAP[dstCol.name] : undefined;

        try {
            await fetch("/api/tasks", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: movedTask?.id,
                    columnId: destination.droppableId,
                    position: destination.index,
                    ...(newStatus && { status: newStatus }),
                }),
            });
        } catch {
            mutate(); // Rollback on error
        }
    };

    // ---- Pin toggle ----
    const togglePin = async (task: TaskType) => {
        // Optimistic
        const newPinned = !task.isPinned;
        if (editingTask?.id === task.id) {
            setEditingTask({ ...editingTask, isPinned: newPinned });
        }
        mutate(
            (current: ProjectType | undefined) => {
                if (!current) return current;
                return {
                    ...current,
                    columns: current.columns.map(col => ({
                        ...col,
                        tasks: col.tasks.map(t =>
                            t.id === task.id ? { ...t, isPinned: newPinned } : t
                        ),
                    })),
                };
            },
            { revalidate: false }
        );

        try {
            await fetch("/api/tasks", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: task.id, isPinned: newPinned }),
            });
            toast.success(task.isPinned ? "Unpinned" : "Pinned to top");
            mutate();
        } catch {
            toast.error("Failed to toggle pin");
            mutate();
        }
    };

    // Pre-sort tasks by pinned status
    const sortedColumns = useMemo(() =>
        (project?.columns ?? []).map(col => ({
            ...col,
            tasks: [...col.tasks].sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0)),
        })),
    [project?.columns]);

    // Flat sorted tasks for table view
    const allTasksSorted = useMemo(() =>
        sortedColumns.flatMap(col => col.tasks.map(task => ({ ...task, columnName: col.name }))),
    [sortedColumns]);

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    if (!project) return null;
    const isOwner = project.ownerId === session?.user?.id;

    // ---- Render ----
    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <Button variant="ghost" size="icon" asChild className="flex-shrink-0">
                        <Link href="/dashboard"><ArrowLeft className="h-4 w-4" /></Link>
                    </Button>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-xl font-bold truncate">{project.name}</h1>
                            {project.category && (
                                <Badge variant="outline" className="text-xs flex-shrink-0" style={{
                                    borderColor: project.category.color + "40",
                                    color: project.category.color
                                }}>
                                    {project.category.name}
                                </Badge>
                            )}
                        </div>
                        {project.description && (
                            <div className="mt-1">
                                <div className={descExpanded ? "" : "line-clamp-2"}>
                                    <RichTextDisplay content={project.description} className="text-sm text-muted-foreground [&>p]:m-0" />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDescExpanded(!descExpanded)}
                                    className="text-xs text-primary hover:underline mt-0.5"
                                >
                                    {descExpanded ? "Show less" : "Show more"}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    {/* Board View Toggle */}
                    <div className="flex items-center border border-border/50 rounded-lg overflow-hidden">
                        <Button variant={boardView === "kanban" ? "default" : "ghost"} size="sm" className="rounded-none h-8 px-2.5" onClick={() => setBoardView("kanban")} title="Kanban">
                            <Columns3 className="h-4 w-4" />
                        </Button>
                        <Button variant={boardView === "list" ? "default" : "ghost"} size="sm" className="rounded-none h-8 px-2.5" onClick={() => setBoardView("list")} title="List">
                            <List className="h-4 w-4" />
                        </Button>
                        <Button variant={boardView === "table" ? "default" : "ghost"} size="sm" className="rounded-none h-8 px-2.5" onClick={() => setBoardView("table")} title="Table">
                            <Table2 className="h-4 w-4" />
                        </Button>
                    </div>
                    <Button variant="ghost" size="icon" onClick={toggleFavorite} title={starred ? "Remove from favorites" : "Add to favorites"}>
                        <Star className={`h-4 w-4 ${starred ? "fill-yellow-400 text-yellow-400" : ""}`} />
                    </Button>
                    <Button size="sm" onClick={() => openNewTask(project.columns[0]?.id || "")}>
                        <Plus className="h-4 w-4 mr-1" /> <span className="hidden sm:inline">Add Task</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setMemberDialogOpen(true)}>
                        <Users className="h-4 w-4 sm:mr-1" /> <span className="hidden sm:inline">Team ({project.members.length})</span>
                    </Button>
                </div>
            </div>

            {/* Kanban Board */}
            {boardView === "kanban" && (
                <DragDropContext onDragEnd={onDragEnd}>
                    <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory md:snap-none" style={{ minHeight: "calc(100vh - 200px)" }}>
                        {sortedColumns.map((column) => (
                            <div key={column.id} className="flex-shrink-0 w-[280px] sm:w-[320px] snap-start">
                                <div className="bg-card/30 rounded-xl border border-border/50 h-full flex flex-col">
                                    <div className="p-3 flex items-center justify-between border-b border-border/30">
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-semibold text-sm">{column.name}</h3>
                                            <span className="text-xs text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">
                                                {column.tasks.length}
                                            </span>
                                        </div>
                                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openNewTask(column.id)}>
                                            <Plus className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>

                                    <Droppable droppableId={column.id}>
                                        {(provided, snapshot) => (
                                            <div
                                                ref={provided.innerRef}
                                                {...provided.droppableProps}
                                                className={`flex-1 p-2 space-y-2 overflow-y-auto transition-colors ${snapshot.isDraggingOver ? "bg-primary/5" : ""}`}
                                            >
                                                {column.tasks.map((task, index) => (
                                                    <Draggable key={task.id} draggableId={task.id} index={index}>
                                                        {(provided, snapshot) => (
                                                            <div
                                                                ref={provided.innerRef}
                                                                {...provided.draggableProps}
                                                                className={`group rounded-lg border bg-card/80 p-3 cursor-pointer hover:border-primary/30 transition-all ${task.isPinned ? "border-amber-500/30 bg-amber-500/5" : "border-border/50"} ${snapshot.isDragging ? "shadow-lg shadow-primary/10 rotate-1" : ""
                                                                    } ${task.isDone ? "opacity-60" : ""}`}
                                                                onClick={() => openEditTask(task)}
                                                            >
                                                                <div className="flex items-start gap-2">
                                                                    <div {...provided.dragHandleProps} className="mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                        <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className="flex items-center gap-1">
                                                                            {task.isPinned && <Pin className="h-3 w-3 text-amber-500 rotate-45 flex-shrink-0" />}
                                                                            <p className={`text-sm font-medium ${task.isDone ? "line-through" : ""}`}>
                                                                                {task.title}
                                                                            </p>
                                                                        </div>
                                                                        <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                                                            {task.labels?.map(l => (
                                                                                <Badge key={l.label.id} variant="outline" className="text-[9px] px-1 py-0 leading-tight" style={{ backgroundColor: `${l.label.color}15`, borderColor: `${l.label.color}30`, color: l.label.color }}>
                                                                                    {l.label.name}
                                                                                </Badge>
                                                                            ))}
                                                                            <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${priorityColors[task.priority]}`}>
                                                                                {task.priority}
                                                                            </Badge>
                                                                            <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${statusColors[task.status] || ""}`}>
                                                                                {task.status.replace("_", " ")}
                                                                            </Badge>
                                                                            {task.dueDate && (
                                                                                <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                                                                    <Calendar className="h-2.5 w-2.5" />
                                                                                    {new Date(task.dueDate).toLocaleDateString()}
                                                                                </span>
                                                                            )}
                                                                            {task._count.comments > 0 && (
                                                                                <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                                                                    <MessageSquare className="h-2.5 w-2.5" /> {task._count.comments}
                                                                                </span>
                                                                            )}
                                                                            {task._count.attachments > 0 && (
                                                                                <span className="text-[10px] text-muted-foreground flex items-center gap-0.5" title="Attachments">
                                                                                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-paperclip"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
                                                                                    {task._count.attachments}
                                                                                </span>
                                                                            )}
                                                                            {task._count.checklistItems > 0 && (
                                                                                <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                                                                    <CheckSquare className="h-2.5 w-2.5" />
                                                                                    {task.checklistItems.filter(i => i.checked).length}/{task._count.checklistItems}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                    {task.assignee && (
                                                                        <Avatar className="h-6 w-6 flex-shrink-0">
                                                                            <AvatarFallback className="text-[10px] bg-primary/20 text-primary">
                                                                                {task.assignee.name.split(" ").map(n => n[0]).join("")}
                                                                            </AvatarFallback>
                                                                        </Avatar>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </Draggable>
                                                ))}
                                                {provided.placeholder}
                                            </div>
                                        )}
                                    </Droppable>
                                </div>
                            </div>
                        ))}
                    </div>
                </DragDropContext>
            )}

            {/* List View */}
            {boardView === "list" && (
                <div className="space-y-3" style={{ minHeight: "calc(100vh - 200px)" }}>
                    {sortedColumns.map((column) => (
                        <div key={column.id} className="bg-card/30 rounded-xl border border-border/50 overflow-hidden">
                            <div className="p-3 flex items-center justify-between border-b border-border/30">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold text-sm">{column.name}</h3>
                                    <span className="text-xs text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">{column.tasks.length}</span>
                                </div>
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openNewTask(column.id)}>
                                    <Plus className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                            <div className="divide-y divide-border/30">
                                {column.tasks.map((task) => (
                                    <div key={task.id} className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/30 transition-colors ${task.isPinned ? "bg-amber-500/5" : ""}`} onClick={() => openEditTask(task)}>
                                        <button onClick={(e) => { e.stopPropagation(); togglePin(task); }} className="flex-shrink-0" title={task.isPinned ? "Unpin" : "Pin"}>
                                            <Pin className={`h-3.5 w-3.5 ${task.isPinned ? "text-amber-500 rotate-45" : "text-muted-foreground/40"}`} />
                                        </button>
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-sm font-medium truncate ${task.isDone ? "line-through text-muted-foreground" : ""}`}>{task.title}</p>
                                        </div>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            {task.labels?.slice(0, 2).map(l => (
                                                <Badge key={l.label.id} variant="outline" className="text-[9px] px-1 py-0 hidden sm:inline-flex" style={{ borderColor: `${l.label.color}30`, color: l.label.color }}>{l.label.name}</Badge>
                                            ))}
                                            <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${priorityColors[task.priority]}`}>{task.priority}</Badge>
                                            {task.dueDate && <span className="text-[10px] text-muted-foreground hidden sm:inline">{new Date(task.dueDate).toLocaleDateString()}</span>}
                                            {task.assignee && (
                                                <Avatar className="h-5 w-5"><AvatarFallback className="text-[8px] bg-primary/20 text-primary">{task.assignee.name.split(" ").map(n => n[0]).join("")}</AvatarFallback></Avatar>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Table View */}
            {boardView === "table" && (
                <div className="rounded-xl border border-border/50 overflow-x-auto" style={{ minHeight: "calc(100vh - 200px)" }}>
                    <table className="w-full text-sm">
                        <thead className="bg-muted/40 border-b border-border/30">
                            <tr>
                                <th className="text-left p-3 font-medium text-muted-foreground w-8"></th>
                                <th className="text-left p-3 font-medium text-muted-foreground">Task</th>
                                <th className="text-left p-3 font-medium text-muted-foreground hidden sm:table-cell">Column</th>
                                <th className="text-left p-3 font-medium text-muted-foreground">Status</th>
                                <th className="text-left p-3 font-medium text-muted-foreground">Priority</th>
                                <th className="text-left p-3 font-medium text-muted-foreground hidden sm:table-cell">Assignee</th>
                                <th className="text-left p-3 font-medium text-muted-foreground hidden sm:table-cell">Due Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/30">
                            {allTasksSorted.map(task => (
                                <tr key={task.id} className={`cursor-pointer hover:bg-muted/20 transition-colors ${task.isPinned ? "bg-amber-500/5" : ""}`} onClick={() => openEditTask(task)}>
                                    <td className="p-3">
                                        <button onClick={(e) => { e.stopPropagation(); togglePin(task); }}>
                                            <Pin className={`h-3.5 w-3.5 ${task.isPinned ? "text-amber-500 rotate-45" : "text-muted-foreground/30"}`} />
                                        </button>
                                    </td>
                                    <td className="p-3">
                                        <span className={`font-medium ${task.isDone ? "line-through text-muted-foreground" : ""}`}>{task.title}</span>
                                    </td>
                                    <td className="p-3 text-muted-foreground hidden sm:table-cell">{task.columnName}</td>
                                    <td className="p-3"><Badge variant="outline" className={`text-[10px] ${statusColors[task.status]}`}>{task.status.replace("_", " ")}</Badge></td>
                                    <td className="p-3"><Badge variant="outline" className={`text-[10px] ${priorityColors[task.priority]}`}>{task.priority}</Badge></td>
                                    <td className="p-3 text-muted-foreground hidden sm:table-cell">{task.assignee?.name || "—"}</td>
                                    <td className="p-3 text-muted-foreground hidden sm:table-cell">{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ---- Task Dialog ---- */}
            <Dialog open={taskDialogOpen} onOpenChange={setTaskDialogOpen}>
                <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden">
                    <DialogHeader>
                        <DialogTitle>{editingTask ? "Edit Task" : "New Task"}</DialogTitle>
                        <DialogDescription>
                            {editingTask ? "Update the task details" : "Add a task to the column"}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        {/* Title */}
                        <div className="space-y-2">
                            <Label>Title *</Label>
                            <Input
                                placeholder="Task title"
                                value={taskTitle}
                                onChange={(e) => setTaskTitle(e.target.value)}
                                className="bg-background/50"
                            />
                        </div>

                        {/* Status & Priority */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select value={taskStatus} onValueChange={setTaskStatus}>
                                    <SelectTrigger className="bg-background/50">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {TASK_STATUSES.map((s) => (
                                            <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Priority</Label>
                                <Select value={taskPriority} onValueChange={setTaskPriority}>
                                    <SelectTrigger className="bg-background/50">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="low">Low</SelectItem>
                                        <SelectItem value="medium">Medium</SelectItem>
                                        <SelectItem value="high">High</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Due Date & Assignee */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Due Date</Label>
                                <Input
                                    type="date"
                                    value={taskDueDate}
                                    onChange={(e) => setTaskDueDate(e.target.value)}
                                    className="bg-background/50"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Assign To</Label>
                                <Select value={taskAssignee} onValueChange={setTaskAssignee}>
                                    <SelectTrigger className="bg-background/50">
                                        <SelectValue placeholder="Unassigned" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="unassigned">Unassigned</SelectItem>
                                        {project?.members.map((m) => (
                                            <SelectItem key={m.user.id} value={m.user.id}>
                                                {m.user.name} ({m.user.email})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Description - Rich Text */}
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <RichTextEditor
                                content={taskDesc}
                                onChange={setTaskDesc}
                                placeholder="Add details, notes, links..."
                            />
                        </div>

                        {/* Checklist */}
                        <div className="space-y-2">
                            <Label className="flex items-center gap-2">
                                <CheckSquare className="h-4 w-4" /> Checklist
                                {checklistItems.length > 0 && (
                                    <span className="text-xs text-muted-foreground">
                                        ({checklistItems.filter(i => i.checked).length}/{checklistItems.length})
                                    </span>
                                )}
                            </Label>

                            {checklistItems.length > 0 && (
                                <div className="w-full bg-muted rounded-full h-1.5">
                                    <div
                                        className="bg-primary h-1.5 rounded-full transition-all"
                                        style={{
                                            width: `${(checklistItems.filter(i => i.checked).length / checklistItems.length) * 100}%`
                                        }}
                                    />
                                </div>
                            )}

                            <div className="space-y-1">
                                {checklistItems.map((item) => (
                                    <div key={item.id} className="flex items-center gap-2 group py-1">
                                        <button
                                            type="button"
                                            onClick={() => toggleChecklistItem(item)}
                                            className="flex-shrink-0"
                                        >
                                            {item.checked ? (
                                                <CheckSquare className="h-4 w-4 text-primary" />
                                            ) : (
                                                <Square className="h-4 w-4 text-muted-foreground" />
                                            )}
                                        </button>
                                        <span className={`flex-1 text-sm ${item.checked ? "line-through text-muted-foreground" : ""}`}>
                                            {item.text}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => deleteChecklistItem(item)}
                                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-2">
                                <Input
                                    placeholder="Add checklist item..."
                                    value={newChecklistText}
                                    onChange={(e) => setNewChecklistText(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addChecklistItem())}
                                    className="bg-background/50 text-sm h-8"
                                />
                                <Button type="button" size="sm" variant="outline" onClick={addChecklistItem} className="h-8 px-3">
                                    <Plus className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        </div>

                        {/* EXTRAS: Labels, Attachments, Dependencies, Time, Pin */}
                        {editingTask && (
                            <>
                                <Separator className="my-4" />
                                <div className="space-y-6">
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant={editingTask.isPinned ? "default" : "outline"}
                                            size="sm"
                                            className="h-8"
                                            onClick={() => togglePin(editingTask)}
                                        >
                                            <Pin className={`h-3.5 w-3.5 mr-1 ${editingTask.isPinned ? "rotate-45" : ""}`} />
                                            {editingTask.isPinned ? "Pinned" : "Pin to top"}
                                        </Button>
                                    </div>
                                    <TaskLabels taskId={editingTask.id} projectId={project.id} initialLabels={editingTask.labels || []} />
                                    <TimeTracker taskId={editingTask.id} />
                                    <TaskDependencies taskId={editingTask.id} projectId={project.id} initialDependencies={editingTask.dependsOn || []} tasks={project.columns.flatMap(c => c.tasks)} />
                                    <TaskAttachments taskId={editingTask.id} initialAttachments={editingTask.attachments || []} />
                                </div>
                            </>
                        )}

                        {/* Comments */}
                        {editingTask && (
                            <>
                                <Separator />
                                <CommentSection
                                    taskId={editingTask.id}
                                    members={project?.members || []}
                                />
                            </>
                        )}
                    </div>

                    <DialogFooter className="gap-2">
                        {editingTask && (
                            <div className="flex gap-2 mr-auto">
                                <Button variant="outline" size="sm" onClick={() => { handleToggleDone(editingTask); setTaskDialogOpen(false); }}>
                                    {editingTask.isDone ? "Reopen" : "Done"}
                                </Button>
                                <Button variant="destructive" size="sm" onClick={() => { handleDeleteTask(editingTask.id); setTaskDialogOpen(false); }}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        )}
                        <Button variant="outline" onClick={() => setTaskDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveTask} disabled={saving || !taskTitle.trim()}>
                            {saving && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                            {editingTask ? "Update" : "Create"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ---- Team Dialog ---- */}
            <Dialog open={memberDialogOpen} onOpenChange={setMemberDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Team Members</DialogTitle>
                        <DialogDescription>Manage your project team</DialogDescription>
                    </DialogHeader>
                    {isOwner && (
                        <div className="flex gap-2">
                            <Input
                                placeholder="Enter email address"
                                value={memberEmail}
                                onChange={(e) => setMemberEmail(e.target.value)}
                                className="bg-background/50"
                                onKeyDown={(e) => e.key === "Enter" && handleAddMember()}
                            />
                            <Button onClick={handleAddMember} disabled={addingMember} size="sm">
                                {addingMember ? <Loader2 className="h-4 w-4 animate-spin" /> : "Invite"}
                            </Button>
                        </div>
                    )}
                    <div className="space-y-2 max-h-[300px] overflow-y-auto">
                        {project?.members.map((member) => (
                            <div key={member.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-background/30">
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-8 w-8">
                                        <AvatarFallback className="bg-primary/20 text-primary text-xs">
                                            {member.user.name.split(" ").map(n => n[0]).join("")}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="text-sm font-medium">{member.user.name}</p>
                                        <p className="text-xs text-muted-foreground">{member.user.email}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="text-xs capitalize">{member.role}</Badge>
                                    {isOwner && member.role !== "owner" && (
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveMember(member.user.id)}>
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}

                        {pendingInvites.length > 0 && (
                            <>
                                <div className="flex items-center gap-2 pt-2">
                                    <div className="h-px flex-1 bg-border/50" />
                                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Pending Invites</span>
                                    <div className="h-px flex-1 bg-border/50" />
                                </div>
                                {pendingInvites.map((invite) => (
                                    <div key={invite.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-amber-500/5 border border-amber-500/10">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-8 w-8">
                                                <AvatarFallback className="bg-amber-500/20 text-amber-500 text-xs">
                                                    <Mail className="h-3.5 w-3.5" />
                                                </AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="text-sm font-medium">{invite.email}</p>
                                                <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                    <Clock className="h-2.5 w-2.5" /> Invited {new Date(invite.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-500">Invited</Badge>
                                            {isOwner && (
                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleCancelInvite(invite.id)}>
                                                    <X className="h-3.5 w-3.5" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
