"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Mail, User, Plus, Trash2, Edit2, Check, X, Loader2, Sparkles, FolderKanban,
    Bell, Globe, Save, Shield, KeyRound, Calendar, ListChecks, MessageSquare, AlertTriangle,
    Smartphone
} from "lucide-react";
import { toast } from "sonner";

interface Category {
    id: string;
    name: string;
    color: string;
    isDefault: boolean;
    _count: { projects: number };
}

interface UserProfile {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
    createdAt: string;
    _count: { projects: number; assignedTasks: number; taskComments: number };
}

const PRESET_COLORS = [
    "#6366f1", "#8b5cf6", "#ec4899", "#f43f5e",
    "#f59e0b", "#10b981", "#06b6d4", "#3b82f6",
    "#64748b", "#84cc16",
];

export default function SettingsPage() {
    const { data: session, update: updateSession } = useSession();
    const user = session?.user;
    const initials = user?.name?.split(" ").map(n => n[0]).join("").toUpperCase() || "U";

    // Profile
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [profileName, setProfileName] = useState("");
    const [savingProfile, setSavingProfile] = useState(false);

    // Password
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [savingPassword, setSavingPassword] = useState(false);

    // Delete account
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [deletingAccount, setDeletingAccount] = useState(false);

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
    const [pushEnabled, setPushEnabled] = useState(false);
    const [pushSupported, setPushSupported] = useState(false);
    const [togglingPush, setTogglingPush] = useState(false);
    const [loadingNotif, setLoadingNotif] = useState(true);
    const [savingNotif, setSavingNotif] = useState(false);

    // Fetch profile
    useEffect(() => {
        fetch("/api/user")
            .then(r => r.json())
            .then(data => {
                if (data && !data.error) {
                    setProfile(data);
                    setProfileName(data.name);
                }
            })
            .catch(() => {});
    }, []);

    // Fetch categories
    const fetchCategories = () => {
        fetch("/api/categories")
            .then(r => r.json())
            .then(data => setCategories(Array.isArray(data) ? data : []))
            .catch(() => {})
            .finally(() => setLoadingCats(false));
    };

    // Fetch notification settings
    const fetchNotifSettings = () => {
        fetch("/api/notification-settings")
            .then(r => r.json())
            .then(data => {
                if (data && !data.error) {
                    setEmailEnabled(data.emailEnabled);
                    setEmailAddress(data.emailAddress || "");
                    setWebhookEnabled(data.webhookEnabled);
                    setWebhookUrl(data.webhookUrl || "");
                    setPushEnabled(data.pushEnabled || false);
                }
            })
            .catch(() => {})
            .finally(() => setLoadingNotif(false));
    };

    useEffect(() => { fetchCategories(); fetchNotifSettings(); }, []);

    // Check push notification support
    useEffect(() => {
        setPushSupported("serviceWorker" in navigator && "PushManager" in window);
    }, []);

    // ---- Profile handlers ----
    const handleUpdateProfile = async () => {
        if (!profileName.trim()) return;
        setSavingProfile(true);
        try {
            const res = await fetch("/api/user", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "update-profile", name: profileName.trim() }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            toast.success("Profile updated");
            setProfile(prev => prev ? { ...prev, name: data.name } : prev);
            await updateSession({ name: data.name });
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to update profile");
        } finally {
            setSavingProfile(false);
        }
    };

    // ---- Password handlers ----
    const handleChangePassword = async () => {
        if (!currentPassword || !newPassword) return;
        if (newPassword !== confirmPassword) {
            toast.error("New passwords don't match");
            return;
        }
        if (newPassword.length < 6) {
            toast.error("Password must be at least 6 characters");
            return;
        }
        setSavingPassword(true);
        try {
            const res = await fetch("/api/user", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "change-password", currentPassword, newPassword }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            toast.success("Password changed successfully");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to change password");
        } finally {
            setSavingPassword(false);
        }
    };

    // ---- Delete account ----
    const handleDeleteAccount = async () => {
        setDeletingAccount(true);
        try {
            const res = await fetch("/api/user?confirm=true", { method: "DELETE" });
            if (!res.ok) throw new Error("Failed to delete account");
            toast.success("Account deleted");
            signOut({ callbackUrl: "/" });
        } catch {
            toast.error("Failed to delete account");
        } finally {
            setDeletingAccount(false);
        }
    };

    // ---- Category handlers ----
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
        if (!res.ok) toast.error(data.error);
        else {
            toast.success("Default categories created");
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

    // ---- Push notification toggle ----
    const handleTogglePush = async (enabled: boolean) => {
        setTogglingPush(true);
        try {
            if (enabled) {
                // Request permission and subscribe
                const permission = await Notification.requestPermission();
                if (permission !== "granted") {
                    toast.error("Push notification permission denied. Please allow in browser settings.");
                    setTogglingPush(false);
                    return;
                }

                // Register service worker
                const registration = await navigator.serviceWorker.register("/sw.js");
                await navigator.serviceWorker.ready;

                // Subscribe to push
                const subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
                });

                const subJson = subscription.toJSON();

                const res = await fetch("/api/push-subscription", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ subscription: subJson }),
                });

                if (res.ok) {
                    setPushEnabled(true);
                    toast.success("Push notifications enabled");
                } else {
                    toast.error("Failed to enable push notifications");
                }
            } else {
                // Unsubscribe
                const registration = await navigator.serviceWorker.getRegistration();
                if (registration) {
                    const subscription = await registration.pushManager.getSubscription();
                    if (subscription) {
                        await subscription.unsubscribe();
                        await fetch("/api/push-subscription", {
                            method: "DELETE",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ endpoint: subscription.endpoint }),
                        });
                    }
                }
                setPushEnabled(false);
                toast.success("Push notifications disabled");
            }
        } catch (err) {
            console.error("Push toggle error:", err);
            toast.error("Failed to update push notifications");
        } finally {
            setTogglingPush(false);
        }
    };

    // ---- Notification handlers ----
    const handleSaveNotifications = async () => {
        setSavingNotif(true);
        try {
            const res = await fetch("/api/notification-settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ emailEnabled, emailAddress, webhookEnabled, webhookUrl }),
            });
            if (res.ok) toast.success("Notification settings saved");
            else toast.error("Failed to save settings");
        } catch {
            toast.error("Failed to save settings");
        } finally {
            setSavingNotif(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">Settings</h1>
                <p className="text-muted-foreground">Manage your account, preferences, and notifications</p>
            </div>

            <Tabs defaultValue="profile" orientation="vertical" className="flex-col sm:flex-row gap-6">
                {/* Sidebar navigation — horizontal on mobile, vertical on desktop */}
                <TabsList variant="line" className="bg-transparent sm:w-[200px] h-auto p-0 gap-0.5 shrink-0 flex-row sm:flex-col overflow-x-auto">
                    <TabsTrigger value="profile" className="justify-start gap-2.5 px-3 py-2.5 h-auto data-[state=active]:bg-muted rounded-lg text-sm whitespace-nowrap">
                        <User className="h-4 w-4" /> Profile
                    </TabsTrigger>
                    <TabsTrigger value="security" className="justify-start gap-2.5 px-3 py-2.5 h-auto data-[state=active]:bg-muted rounded-lg text-sm whitespace-nowrap">
                        <Shield className="h-4 w-4" /> Security
                    </TabsTrigger>
                    <TabsTrigger value="categories" className="justify-start gap-2.5 px-3 py-2.5 h-auto data-[state=active]:bg-muted rounded-lg text-sm whitespace-nowrap">
                        <FolderKanban className="h-4 w-4" /> Categories
                    </TabsTrigger>
                    <TabsTrigger value="notifications" className="justify-start gap-2.5 px-3 py-2.5 h-auto data-[state=active]:bg-muted rounded-lg text-sm whitespace-nowrap">
                        <Bell className="h-4 w-4" /> Notifications
                    </TabsTrigger>
                </TabsList>

                {/* Content area */}
                <div className="flex-1 min-w-0 max-w-2xl">
                    {/* ========== PROFILE TAB ========== */}
                    <TabsContent value="profile" className="space-y-6 mt-0">
                        {/* Profile Card */}
                        <Card className="bg-card/50 border-border/50">
                            <CardHeader>
                                <CardTitle className="text-lg">Profile Information</CardTitle>
                                <CardDescription>Update your personal details</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {/* Avatar & Info */}
                                <div className="flex items-center gap-4">
                                    <Avatar className="h-20 w-20">
                                        <AvatarFallback className="bg-primary/20 text-primary text-2xl font-semibold">
                                            {initials}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="text-lg font-semibold">{profile?.name || user?.name}</p>
                                        <p className="text-sm text-muted-foreground">{profile?.email || user?.email}</p>
                                        {profile?.createdAt && (
                                            <p className="text-xs text-muted-foreground mt-1">
                                                Member since {new Date(profile.createdAt).toLocaleDateString("en-US", {
                                                    month: "long", year: "numeric"
                                                })}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <Separator />

                                {/* Edit Name */}
                                <div className="space-y-2">
                                    <Label>Display Name</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            value={profileName}
                                            onChange={(e) => setProfileName(e.target.value)}
                                            placeholder="Your name"
                                            className="bg-background/50"
                                        />
                                        <Button
                                            onClick={handleUpdateProfile}
                                            disabled={savingProfile || !profileName.trim() || profileName.trim() === profile?.name}
                                        >
                                            {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
                                            Save
                                        </Button>
                                    </div>
                                </div>

                                {/* Email (read-only) */}
                                <div className="space-y-2">
                                    <Label>Email Address</Label>
                                    <div className="flex items-center gap-2">
                                        <Input
                                            value={profile?.email || user?.email || ""}
                                            disabled
                                            className="bg-background/30 text-muted-foreground"
                                        />
                                        <Badge variant="secondary" className="shrink-0">Verified</Badge>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Account Stats */}
                        {profile?._count && (
                            <Card className="bg-card/50 border-border/50">
                                <CardHeader>
                                    <CardTitle className="text-lg">Account Activity</CardTitle>
                                    <CardDescription>Overview of your account usage</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="flex items-center gap-3 p-3 rounded-lg bg-background/30">
                                            <div className="p-2 rounded-lg bg-indigo-500/10">
                                                <FolderKanban className="h-4 w-4 text-indigo-400" />
                                            </div>
                                            <div>
                                                <p className="text-2xl font-bold">{profile._count.projects}</p>
                                                <p className="text-xs text-muted-foreground">Projects</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 p-3 rounded-lg bg-background/30">
                                            <div className="p-2 rounded-lg bg-amber-500/10">
                                                <ListChecks className="h-4 w-4 text-amber-400" />
                                            </div>
                                            <div>
                                                <p className="text-2xl font-bold">{profile._count.assignedTasks}</p>
                                                <p className="text-xs text-muted-foreground">Tasks</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 p-3 rounded-lg bg-background/30">
                                            <div className="p-2 rounded-lg bg-emerald-500/10">
                                                <MessageSquare className="h-4 w-4 text-emerald-400" />
                                            </div>
                                            <div>
                                                <p className="text-2xl font-bold">{profile._count.taskComments}</p>
                                                <p className="text-xs text-muted-foreground">Comments</p>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </TabsContent>

                    {/* ========== SECURITY TAB ========== */}
                    <TabsContent value="security" className="space-y-6 mt-0">
                        {/* Change Password */}
                        <Card className="bg-card/50 border-border/50">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <KeyRound className="h-5 w-5" /> Change Password
                                </CardTitle>
                                <CardDescription>Update your password to keep your account secure</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Current Password</Label>
                                    <Input
                                        type="password"
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        placeholder="Enter current password"
                                        className="bg-background/50"
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>New Password</Label>
                                        <Input
                                            type="password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="At least 6 characters"
                                            className="bg-background/50"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Confirm New Password</Label>
                                        <Input
                                            type="password"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="Confirm new password"
                                            className="bg-background/50"
                                        />
                                    </div>
                                </div>
                                {newPassword && confirmPassword && newPassword !== confirmPassword && (
                                    <p className="text-xs text-destructive">Passwords don&apos;t match</p>
                                )}
                                <Button
                                    onClick={handleChangePassword}
                                    disabled={savingPassword || !currentPassword || !newPassword || !confirmPassword || newPassword !== confirmPassword}
                                >
                                    {savingPassword ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <KeyRound className="h-4 w-4 mr-1" />}
                                    Update Password
                                </Button>
                            </CardContent>
                        </Card>

                        {/* Sessions Info */}
                        <Card className="bg-card/50 border-border/50">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Shield className="h-5 w-5" /> Session
                                </CardTitle>
                                <CardDescription>Manage your active session</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center justify-between p-3 rounded-lg bg-background/30">
                                    <div className="flex items-center gap-3">
                                        <div className="h-2 w-2 rounded-full bg-green-500" />
                                        <div>
                                            <p className="text-sm font-medium">Current Session</p>
                                            <p className="text-xs text-muted-foreground">{user?.email}</p>
                                        </div>
                                    </div>
                                    <Button variant="outline" size="sm" onClick={() => signOut({ callbackUrl: "/login" })}>
                                        Sign Out
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Danger Zone */}
                        <Card className="border-destructive/30">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                                    <AlertTriangle className="h-5 w-5" /> Danger Zone
                                </CardTitle>
                                <CardDescription>Irreversible and destructive actions</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center justify-between p-3 rounded-lg border border-destructive/20 bg-destructive/5">
                                    <div>
                                        <p className="text-sm font-medium">Delete Account</p>
                                        <p className="text-xs text-muted-foreground">
                                            Permanently delete your account and all associated data
                                        </p>
                                    </div>
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => setShowDeleteDialog(true)}
                                    >
                                        <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete Account
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* ========== CATEGORIES TAB ========== */}
                    <TabsContent value="categories" className="space-y-6 mt-0">
                        <Card className="bg-card/50 border-border/50">
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <FolderKanban className="h-5 w-5" /> Project Categories
                                        </CardTitle>
                                        <CardDescription>Organize your projects into categories</CardDescription>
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
                                    <div className="flex justify-center py-6">
                                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                                    </div>
                                ) : categories.length > 0 ? (
                                    <div className="space-y-1.5">
                                        {categories.map((cat) => (
                                            <div key={cat.id} className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-background/30 group hover:bg-background/50 transition-colors">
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
                                                            autoFocus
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
                                    <p className="text-sm text-muted-foreground text-center py-6">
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
                    </TabsContent>

                    {/* ========== NOTIFICATIONS TAB ========== */}
                    <TabsContent value="notifications" className="space-y-6 mt-0">
                        <Card className="bg-card/50 border-border/50">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Bell className="h-5 w-5" /> Notification Preferences
                                </CardTitle>
                                <CardDescription>Choose how you want to receive notifications</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {loadingNotif ? (
                                    <div className="flex justify-center py-6">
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
                                                        <p className="text-xs text-muted-foreground">Get notified via email for mentions and task updates</p>
                                                    </div>
                                                </div>
                                                <Switch
                                                    checked={emailEnabled}
                                                    onCheckedChange={setEmailEnabled}
                                                />
                                            </div>
                                            {emailEnabled && (
                                                <div className="ml-11 space-y-2">
                                                    <Label className="text-xs">Email Address</Label>
                                                    <Input
                                                        type="email"
                                                        placeholder="your@email.com"
                                                        value={emailAddress}
                                                        onChange={(e) => setEmailAddress(e.target.value)}
                                                        className="bg-background/50 h-9 text-sm"
                                                    />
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
                                                        <p className="text-xs text-muted-foreground">Send events to an external URL (Slack, Discord, etc.)</p>
                                                    </div>
                                                </div>
                                                <Switch
                                                    checked={webhookEnabled}
                                                    onCheckedChange={setWebhookEnabled}
                                                />
                                            </div>
                                            {webhookEnabled && (
                                                <div className="ml-11 space-y-2">
                                                    <Label className="text-xs">Webhook URL</Label>
                                                    <Input
                                                        type="url"
                                                        placeholder="https://hooks.slack.com/services/..."
                                                        value={webhookUrl}
                                                        onChange={(e) => setWebhookUrl(e.target.value)}
                                                        className="bg-background/50 h-9 text-sm font-mono"
                                                    />
                                                    <p className="text-[10px] text-muted-foreground">
                                                        Receives POST with JSON: {'{'}event, title, message, userId, timestamp, data{'}'}
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Browser Push Notifications */}
                                        {pushSupported && (
                                            <>
                                                <Separator />
                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 rounded-lg bg-purple-500/10">
                                                                <Smartphone className="h-4 w-4 text-purple-400" />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-medium">Browser Push Notifications</p>
                                                                <p className="text-xs text-muted-foreground">Get real-time desktop notifications in your browser</p>
                                                            </div>
                                                        </div>
                                                        <Switch
                                                            checked={pushEnabled}
                                                            onCheckedChange={handleTogglePush}
                                                            disabled={togglingPush}
                                                        />
                                                    </div>
                                                    {pushEnabled && (
                                                        <p className="ml-11 text-xs text-muted-foreground">
                                                            Push notifications are active on this browser. You&apos;ll receive alerts for task assignments, mentions, and due dates.
                                                        </p>
                                                    )}
                                                </div>
                                            </>
                                        )}

                                        <Button
                                            className="w-full"
                                            disabled={savingNotif}
                                            onClick={handleSaveNotifications}
                                        >
                                            {savingNotif ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                                            Save Notification Settings
                                        </Button>
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </div>
            </Tabs>

            {/* Delete Account Confirmation */}
            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete your account,
                            all your projects, tasks, comments, and remove your data from all shared projects.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-2 py-2">
                        <Label className="text-sm">
                            Type <span className="font-mono font-bold text-destructive">delete my account</span> to confirm
                        </Label>
                        <Input
                            value={deleteConfirmText}
                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                            placeholder="delete my account"
                            className="bg-background/50"
                        />
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteAccount}
                            disabled={deletingAccount || deleteConfirmText !== "delete my account"}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deletingAccount ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Trash2 className="h-4 w-4 mr-1" />}
                            Delete Account
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
