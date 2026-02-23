"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
    Mail, User, Plus, Trash2, Edit2, Check, X, Loader2, Sparkles, FolderKanban,
    Bell, Globe, Save
} from "lucide-react";
import { toast } from "sonner";

interface Category {
    id: string;
    name: string;
    color: string;
    isDefault: boolean;
    _count: { projects: number };
}

const PRESET_COLORS = [
    "#6366f1", "#8b5cf6", "#ec4899", "#f43f5e",
    "#f59e0b", "#10b981", "#06b6d4", "#3b82f6",
    "#64748b", "#84cc16",
];

export default function SettingsPage() {
    const { data: session } = useSession();
    const user = session?.user;
    const initials = user?.name?.split(" ").map(n => n[0]).join("").toUpperCase() || "U";

    // Categories
    const [categories, setCategories] = useState<Category[]>([]);
    const [loadingCats, setLoadingCats] = useState(true);
    const [newCatName, setNewCatName] = useState("");
    const [newCatColor, setNewCatColor] = useState("#6366f1");
    const [editingCatId, setEditingCatId] = useState<string | null>(null);
    const [editCatName, setEditCatName] = useState("");
    const [editCatColor, setEditCatColor] = useState("");
    const [initializing, setInitializing] = useState(false);

    // Notification Settings
    const [emailEnabled, setEmailEnabled] = useState(false);
    const [emailAddress, setEmailAddress] = useState("");
    const [webhookEnabled, setWebhookEnabled] = useState(false);
    const [webhookUrl, setWebhookUrl] = useState("");
    const [loadingNotif, setLoadingNotif] = useState(true);
    const [savingNotif, setSavingNotif] = useState(false);

    const fetchCategories = () => {
        fetch("/api/categories")
            .then(r => r.json())
            .then(data => setCategories(Array.isArray(data) ? data : []))
            .catch(() => { })
            .finally(() => setLoadingCats(false));
    };

    const fetchNotifSettings = () => {
        fetch("/api/notification-settings")
            .then(r => r.json())
            .then(data => {
                if (data && !data.error) {
                    setEmailEnabled(data.emailEnabled);
                    setEmailAddress(data.emailAddress || "");
                    setWebhookEnabled(data.webhookEnabled);
                    setWebhookUrl(data.webhookUrl || "");
                }
            })
            .catch(() => { })
            .finally(() => setLoadingNotif(false));
    };

    useEffect(() => { fetchCategories(); fetchNotifSettings(); }, []);

    const handleAddCategory = async () => {
        if (!newCatName.trim()) return;
        const res = await fetch("/api/categories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: newCatName, color: newCatColor }),
        });
        const data = await res.json();
        if (!res.ok) { toast.error(data.error); return; }
        toast.success("Category added");
        setNewCatName("");
        fetchCategories();
    };

    const handleInitDefaults = async () => {
        setInitializing(true);
        const res = await fetch("/api/categories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ initDefaults: true }),
        });
        const data = await res.json();
        if (!res.ok) { toast.error(data.error); }
        else {
            toast.success("Default categories initialized!");
            setCategories(data);
        }
        setInitializing(false);
    };

    const handleUpdateCategory = async (id: string) => {
        if (!editCatName.trim()) return;
        await fetch("/api/categories", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, name: editCatName, color: editCatColor }),
        });
        toast.success("Category updated");
        setEditingCatId(null);
        fetchCategories();
    };

    const handleDeleteCategory = async (id: string) => {
        await fetch(`/api/categories?id=${id}`, { method: "DELETE" });
        toast.success("Category deleted");
        fetchCategories();
    };

    return (
        <div className="space-y-6 max-w-2xl">
            <div>
                <h1 className="text-2xl font-bold">Settings</h1>
                <p className="text-muted-foreground">Manage your account and preferences</p>
            </div>

            {/* Profile */}
            <Card className="bg-card/50 border-border/50">
                <CardHeader>
                    <CardTitle className="text-lg">Profile</CardTitle>
                    <CardDescription>Your account information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16">
                            <AvatarFallback className="bg-primary/20 text-primary text-xl">{initials}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="text-lg font-semibold">{user?.name}</p>
                            <Badge className="mt-1">Pro</Badge>
                        </div>
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center gap-3 p-3 rounded-lg bg-background/30">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <p className="text-xs text-muted-foreground">Name</p>
                                <p className="text-sm font-medium">{user?.name}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 rounded-lg bg-background/30">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <p className="text-xs text-muted-foreground">Email</p>
                                <p className="text-sm font-medium">{user?.email}</p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Separator />

            {/* Categories */}
            <Card className="bg-card/50 border-border/50">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <FolderKanban className="h-5 w-5" /> Categories
                            </CardTitle>
                            <CardDescription>
                                Organize your projects into categories
                            </CardDescription>
                        </div>
                        {categories.length === 0 && (
                            <Button variant="outline" size="sm" onClick={handleInitDefaults} disabled={initializing}>
                                {initializing ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
                                Initialize Defaults
                            </Button>
                        )}
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Category list */}
                    {loadingCats ? (
                        <div className="flex justify-center py-4">
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        </div>
                    ) : categories.length > 0 ? (
                        <div className="space-y-2">
                            {categories.map((cat) => (
                                <div key={cat.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-background/30 group">
                                    {editingCatId === cat.id ? (
                                        <div className="flex items-center gap-2 flex-1">
                                            <input
                                                type="color"
                                                value={editCatColor}
                                                onChange={(e) => setEditCatColor(e.target.value)}
                                                className="w-6 h-6 rounded border-0 cursor-pointer bg-transparent"
                                            />
                                            <Input
                                                value={editCatName}
                                                onChange={(e) => setEditCatName(e.target.value)}
                                                className="h-7 text-sm bg-background/50"
                                                onKeyDown={(e) => e.key === "Enter" && handleUpdateCategory(cat.id)}
                                            />
                                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleUpdateCategory(cat.id)}>
                                                <Check className="h-3.5 w-3.5 text-green-400" />
                                            </Button>
                                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingCatId(null)}>
                                                <X className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex items-center gap-3">
                                                <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                                                <span className="text-sm font-medium">{cat.name}</span>
                                                {cat.isDefault && (
                                                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">default</Badge>
                                                )}
                                                <span className="text-xs text-muted-foreground">
                                                    {cat._count.projects} project{cat._count.projects !== 1 ? "s" : ""}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button
                                                    size="icon" variant="ghost" className="h-7 w-7"
                                                    onClick={() => {
                                                        setEditingCatId(cat.id);
                                                        setEditCatName(cat.name);
                                                        setEditCatColor(cat.color);
                                                    }}
                                                >
                                                    <Edit2 className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button
                                                    size="icon" variant="ghost" className="h-7 w-7 text-destructive"
                                                    onClick={() => handleDeleteCategory(cat.id)}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">
                            No categories yet. Click &quot;Initialize Defaults&quot; or add your own below.
                        </p>
                    )}

                    <Separator />

                    {/* Add new category */}
                    <div>
                        <Label className="text-sm mb-2 block">Add Category</Label>
                        <div className="flex items-center gap-2">
                            <input
                                type="color"
                                value={newCatColor}
                                onChange={(e) => setNewCatColor(e.target.value)}
                                className="w-8 h-8 rounded border border-border cursor-pointer bg-transparent"
                            />
                            <Input
                                placeholder="Category name"
                                value={newCatName}
                                onChange={(e) => setNewCatName(e.target.value)}
                                className="bg-background/50 flex-1"
                                onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
                            />
                            <Button size="sm" onClick={handleAddCategory} disabled={!newCatName.trim()}>
                                <Plus className="h-4 w-4 mr-1" /> Add
                            </Button>
                        </div>
                        {/* Color presets */}
                        <div className="flex gap-1.5 mt-2">
                            {PRESET_COLORS.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => setNewCatColor(c)}
                                    className={`w-5 h-5 rounded-full transition-transform hover:scale-125 ${newCatColor === c ? "ring-2 ring-white ring-offset-2 ring-offset-background" : ""}`}
                                    style={{ backgroundColor: c }}
                                />
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Separator />

            {/* Notification Settings */}
            <Card className="bg-card/50 border-border/50">
                <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Bell className="h-5 w-5" /> Notification Settings
                    </CardTitle>
                    <CardDescription>
                        Configure how you receive notifications
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {loadingNotif ? (
                        <div className="flex justify-center py-4">
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        </div>
                    ) : (
                        <>
                            {/* Email Notifications */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-lg bg-blue-500/10">
                                            <Mail className="h-4 w-4 text-blue-400" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium">Email Notifications</p>
                                            <p className="text-xs text-muted-foreground">Receive notifications via email</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setEmailEnabled(!emailEnabled)}
                                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${emailEnabled ? "bg-primary" : "bg-muted"}`}
                                    >
                                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${emailEnabled ? "translate-x-6" : "translate-x-1"}`} />
                                    </button>
                                </div>
                                {emailEnabled && (
                                    <div className="ml-11 space-y-2">
                                        <Label className="text-xs">Email Address</Label>
                                        <Input
                                            type="email"
                                            placeholder="your@email.com"
                                            value={emailAddress}
                                            onChange={(e) => setEmailAddress(e.target.value)}
                                            className="bg-background/50 h-8 text-sm"
                                        />
                                        <p className="text-[10px] text-muted-foreground">
                                            Requires SMTP configuration (SMTP_HOST, SMTP_USER, SMTP_PASS in .env)
                                        </p>
                                    </div>
                                )}
                            </div>

                            <Separator />

                            {/* Webhook Notifications */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-lg bg-green-500/10">
                                            <Globe className="h-4 w-4 text-green-400" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium">Webhook Notifications</p>
                                            <p className="text-xs text-muted-foreground">Send notifications to a webhook URL</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setWebhookEnabled(!webhookEnabled)}
                                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${webhookEnabled ? "bg-primary" : "bg-muted"}`}
                                    >
                                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${webhookEnabled ? "translate-x-6" : "translate-x-1"}`} />
                                    </button>
                                </div>
                                {webhookEnabled && (
                                    <div className="ml-11 space-y-2">
                                        <Label className="text-xs">Webhook URL</Label>
                                        <Input
                                            type="url"
                                            placeholder="https://your-webhook.url/endpoint"
                                            value={webhookUrl}
                                            onChange={(e) => setWebhookUrl(e.target.value)}
                                            className="bg-background/50 h-8 text-sm font-mono"
                                        />
                                        <p className="text-[10px] text-muted-foreground">
                                            Receives POST with JSON: {'{'}event, title, message, userId, timestamp, data{'}'}
                                        </p>
                                    </div>
                                )}
                            </div>

                            <Button
                                className="w-full"
                                disabled={savingNotif}
                                onClick={async () => {
                                    setSavingNotif(true);
                                    try {
                                        const res = await fetch("/api/notification-settings", {
                                            method: "PUT",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({ emailEnabled, emailAddress, webhookEnabled, webhookUrl }),
                                        });
                                        if (res.ok) toast.success("Notification settings saved!");
                                        else toast.error("Failed to save settings");
                                    } catch { toast.error("Failed to save settings"); }
                                    finally { setSavingNotif(false); }
                                }}
                            >
                                {savingNotif ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                                Save Notification Settings
                            </Button>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
