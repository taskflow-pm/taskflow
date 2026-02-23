"use client";

import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Plus, X, Tag, File as FileIcon, Link as LinkIcon, Download, Trash2, Loader2 } from "lucide-react";

// --- Types ---
interface LabelType { id: string; name: string; color: string; }
interface AttachmentType { id: string; filename: string; url: string; size: number; createdAt: string; }
interface DependencyType { id: string; type: string; dependsOn: { id: string; title: string; isDone: boolean; } }

// --- 1. Task Labels Component ---
export function TaskLabels({ taskId, projectId, initialLabels = [] }: { taskId: string, projectId: string, initialLabels: { label: LabelType }[] }) {
    const [taskLabels, setTaskLabels] = useState(initialLabels.map(l => l.label));
    const [projectLabels, setProjectLabels] = useState<LabelType[]>([]);
    const [newLabelName, setNewLabelName] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!projectId) return;
        fetch(`/api/labels?projectId=${projectId}`).then(r => r.json()).then(setProjectLabels).catch(() => { });
    }, [projectId]);

    const toggleLabel = async (label: LabelType) => {
        if (!taskId) return;
        setLoading(true);
        const res = await fetch("/api/labels", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ taskId, labelId: label.id })
        });
        const data = await res.json();
        if (data.attached) {
            setTaskLabels(prev => [...prev, label]);
        } else {
            setTaskLabels(prev => prev.filter(l => l.id !== label.id));
        }
        setLoading(false);
    };

    const createLabel = async () => {
        if (!newLabelName.trim()) return;
        setLoading(true);
        const res = await fetch("/api/labels", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ projectId, name: newLabelName, color: "#" + Math.floor(Math.random() * 16777215).toString(16) })
        });
        const newLabel = await res.json();
        if (newLabel.id) {
            setProjectLabels(prev => [...prev, newLabel]);
            toggleLabel(newLabel);
            setNewLabelName("");
        }
        setLoading(false);
    };

    return (
        <div className="space-y-2">
            <Label className="flex items-center gap-2"><Tag className="h-4 w-4" /> Labels</Label>
            <div className="flex flex-wrap gap-2 items-center">
                {taskLabels.map(label => (
                    <Badge key={label.id} variant="outline" className="text-xs" style={{ backgroundColor: `${label.color}20`, borderColor: `${label.color}40`, color: label.color }}>
                        {label.name}
                        {taskId && (
                            <button onClick={() => toggleLabel(label)} className="ml-1 hover:text-white/80 rounded-full"><X className="h-3 w-3" /></button>
                        )}
                    </Badge>
                ))}

                {taskId && (
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" size="sm" className="h-6 px-2 text-xs border-dashed">
                                <Plus className="h-3 w-3 mr-1" /> Add Label
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-64 p-3" align="start">
                            <h4 className="text-sm font-semibold mb-3">Project Labels</h4>
                            <div className="space-y-2 max-h-[200px] overflow-y-auto mb-3">
                                {projectLabels.map(l => {
                                    const active = taskLabels.some(tl => tl.id === l.id);
                                    return (
                                        <button
                                            key={l.id}
                                            disabled={loading}
                                            onClick={() => toggleLabel(l)}
                                            className={`w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-md transition-colors ${active ? 'bg-primary/20 text-primary' : 'hover:bg-accent'}`}
                                        >
                                            <span className="flex items-center gap-2">
                                                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: l.color }} />
                                                {l.name}
                                            </span>
                                            {active && <span className="opacity-70 text-[10px]">Added</span>}
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="flex gap-2 pt-2 border-t border-border">
                                <Input
                                    size={1}
                                    placeholder="New label..."
                                    className="h-7 text-xs"
                                    value={newLabelName}
                                    onChange={(e) => setNewLabelName(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && createLabel()}
                                />
                                <Button size="icon" className="h-7 w-7" disabled={loading} onClick={createLabel}>
                                    {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                                </Button>
                            </div>
                        </PopoverContent>
                    </Popover>
                )}
            </div>
            {!taskId && taskLabels.length === 0 && <p className="text-xs text-muted-foreground">Save task to add labels.</p>}
        </div>
    );
}

// --- 2. Task Attachments Component ---
export function TaskAttachments({ taskId, initialAttachments = [] }: { taskId: string, initialAttachments: AttachmentType[] }) {
    const [attachments, setAttachments] = useState(initialAttachments);
    const [uploading, setUploading] = useState(false);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || !e.target.files[0] || !taskId) return;

        const file = e.target.files[0];
        const formData = new FormData();
        formData.append("file", file);
        formData.append("taskId", taskId);

        setUploading(true);
        const res = await fetch("/api/attachments", { method: "POST", body: formData });
        const newAttachment = await res.json();
        if (newAttachment.id) {
            setAttachments(prev => [newAttachment, ...prev]);
        }
        setUploading(false);
    };

    const handleDelete = async (id: string) => {
        const res = await fetch(`/api/attachments?id=${id}`, { method: "DELETE" });
        if (res.ok) {
            setAttachments(prev => prev.filter(a => a.id !== id));
        }
    };

    return (
        <div className="space-y-3">
            <Label className="flex items-center gap-2"><FileIcon className="h-4 w-4" /> Attachments</Label>

            {taskId ? (
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="sm" asChild className="h-8 cursor-pointer relative overflow-hidden">
                        <label>
                            {uploading ? <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" /> : <Plus className="h-3.5 w-3.5 mr-2" />}
                            Upload File
                            <input type="file" className="absolute inset-0 opacity-0 cursor-pointer hidden" onChange={handleUpload} disabled={uploading} />
                        </label>
                    </Button>
                    <span className="text-xs text-muted-foreground">Max 10MB</span>
                </div>
            ) : <p className="text-xs text-muted-foreground">Save task to upload files.</p>}

            <div className="space-y-2">
                {attachments.map(file => (
                    <div key={file.id} className="flex items-center justify-between p-2 rounded-lg border border-border/50 bg-background/50 hover:bg-background/80 transition-colors group">
                        <div className="flex items-center gap-3 overflow-hidden">
                            <div className="p-2 bg-primary/10 rounded">
                                <FileIcon className="h-4 w-4 text-primary" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-medium truncate">{file.filename}</p>
                                <p className="text-[10px] text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB • {new Date(file.createdAt).toLocaleDateString()}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button size="icon" variant="ghost" className="h-7 w-7" asChild>
                                <a href={file.url} download target="_blank" rel="noreferrer"><Download className="h-3.5 w-3.5" /></a>
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(file.id)}>
                                <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// --- 3. Task Dependencies Component ---
export function TaskDependencies({ taskId, projectId, initialDependencies = [], tasks = [] }: { taskId: string, projectId: string, initialDependencies: DependencyType[], tasks: any[] }) {
    const [deps, setDeps] = useState(initialDependencies);
    const [loading, setLoading] = useState(false);
    const availableTasks = tasks.filter(t => t.id !== taskId && !deps.some(d => d.dependsOn.id === t.id));

    const addDependency = async (dependsOnId: string) => {
        if (!taskId) return;
        setLoading(true);
        const res = await fetch("/api/dependencies", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ taskId, dependsOnId, type: "blocked_by" })
        });
        const newDep = await res.json();
        if (newDep.id) {
            setDeps(prev => [...prev, newDep]);
        }
        setLoading(false);
    };

    const removeDependency = async (id: string) => {
        setLoading(true);
        const res = await fetch(`/api/dependencies?id=${id}`, { method: "DELETE" });
        if (res.ok) {
            setDeps(prev => prev.filter(d => d.id !== id));
        }
        setLoading(false);
    };

    return (
        <div className="space-y-3">
            <Label className="flex items-center gap-2"><LinkIcon className="h-4 w-4" /> Blocked By</Label>

            <div className="space-y-2">
                {deps.map(dep => (
                    <div key={dep.id} className="flex items-center justify-between p-2 rounded border border-red-500/20 bg-red-500/5 group">
                        <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dep.dependsOn.isDone ? 'bg-green-500' : 'bg-red-500'}`} />
                            <span className={`text-sm truncate ${dep.dependsOn.isDone ? 'line-through text-muted-foreground' : ''}`}>{dep.dependsOn.title}</span>
                        </div>
                        <Button size="icon" variant="ghost" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => removeDependency(dep.id)}>
                            <X className="h-3 w-3" />
                        </Button>
                    </div>
                ))}
            </div>

            {taskId ? (
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className="h-8 border-dashed" disabled={loading}>
                            <Plus className="h-3.5 w-3.5 mr-2" /> Add Blocker
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-0" align="start">
                        <div className="p-2 border-b border-border bg-muted/50 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            Select Task
                        </div>
                        <div className="max-h-[250px] overflow-y-auto p-1">
                            {availableTasks.length === 0 ? (
                                <p className="text-sm p-4 text-center text-muted-foreground">No available tasks</p>
                            ) : (
                                availableTasks.map(t => (
                                    <button
                                        key={t.id}
                                        onClick={() => addDependency(t.id)}
                                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-accent rounded transition-colors"
                                    >
                                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${t.isDone ? 'bg-green-500' : 'bg-amber-500'}`} />
                                        <span className="truncate">{t.title}</span>
                                    </button>
                                ))
                            )}
                        </div>
                    </PopoverContent>
                </Popover>
            ) : <p className="text-xs text-muted-foreground">Save task to link dependencies.</p>}
        </div>
    );
}
