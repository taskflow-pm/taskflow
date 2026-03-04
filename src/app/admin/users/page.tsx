"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Search, ShieldBan, ShieldCheck, Trash2, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";

interface UserItem {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
    role: string;
    isBanned: boolean;
    bannedAt: string | null;
    emailVerified: boolean;
    createdAt: string;
    _count: { projects: number; assignedTasks: number };
}

interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export default function AdminUsersPage() {
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<UserItem | null>(null);

    // Debounce search
    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 300);
        return () => clearTimeout(timeout);
    }, [search]);

    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (debouncedSearch) params.set("search", debouncedSearch);

    const { data, isLoading, mutate } = useSWR(`/api/admin/users?${params}`, fetcher, { revalidateOnFocus: false });
    const users: UserItem[] = data?.users || [];
    const pagination: Pagination = data?.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 };

    const handleBanToggle = async (user: UserItem) => {
        setActionLoading(user.id);
        try {
            const res = await fetch(`/api/admin/users/${user.id}/ban`, { method: "PATCH" });
            if (!res.ok) {
                const data = await res.json();
                toast.error(data.error || "Failed to update ban status");
                return;
            }
            toast.success(user.isBanned ? `${user.name} has been unbanned` : `${user.name} has been banned`);
            mutate();
        } catch {
            toast.error("Failed to update ban status");
        } finally {
            setActionLoading(null);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setActionLoading(deleteTarget.id);
        try {
            const res = await fetch(`/api/admin/users/${deleteTarget.id}`, { method: "DELETE" });
            if (!res.ok) {
                const data = await res.json();
                toast.error(data.error || "Failed to delete user");
                return;
            }
            toast.success(`${deleteTarget.name} has been deleted`);
            setDeleteTarget(null);
            mutate();
        } catch {
            toast.error("Failed to delete user");
        } finally {
            setActionLoading(null);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">User Management</h1>
                <p className="text-muted-foreground">View, search, ban, or remove users</p>
            </div>

            {/* Search */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search by name or email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                />
            </div>

            {/* Users Table */}
            <Card className="bg-card/50 border-border/50">
                <CardContent className="p-0">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : users.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">No users found</div>
                    ) : (
                        <>
                            {/* Desktop: Table */}
                            <div className="hidden md:block overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-border/50">
                                            <th className="text-left py-3 px-4 text-muted-foreground font-medium">User</th>
                                            <th className="text-left py-3 px-4 text-muted-foreground font-medium">Email</th>
                                            <th className="text-left py-3 px-4 text-muted-foreground font-medium">Projects</th>
                                            <th className="text-left py-3 px-4 text-muted-foreground font-medium">Tasks</th>
                                            <th className="text-left py-3 px-4 text-muted-foreground font-medium">Status</th>
                                            <th className="text-left py-3 px-4 text-muted-foreground font-medium">Joined</th>
                                            <th className="text-right py-3 px-4 text-muted-foreground font-medium">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {users.map((user) => {
                                            const initials = user.name?.split(" ").map(n => n[0]).join("").toUpperCase() || "U";
                                            return (
                                                <tr key={user.id} className="border-b border-border/30 hover:bg-muted/30">
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-center gap-3">
                                                            <Avatar className="h-8 w-8">
                                                                <AvatarFallback className="bg-primary/20 text-primary text-xs">
                                                                    {initials}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <div>
                                                                <p className="font-medium">{user.name}</p>
                                                                {user.role === "admin" && (
                                                                    <Badge variant="outline" className="text-[10px] px-1 py-0 text-amber-400 border-amber-400/30">
                                                                        Admin
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-4 text-muted-foreground">{user.email}</td>
                                                    <td className="py-3 px-4">{user._count.projects}</td>
                                                    <td className="py-3 px-4">{user._count.assignedTasks}</td>
                                                    <td className="py-3 px-4">
                                                        {user.isBanned ? (
                                                            <Badge variant="destructive" className="text-xs">Banned</Badge>
                                                        ) : (
                                                            <Badge variant="secondary" className="text-xs">Active</Badge>
                                                        )}
                                                    </td>
                                                    <td className="py-3 px-4 text-muted-foreground">
                                                        {new Date(user.createdAt).toLocaleDateString()}
                                                    </td>
                                                    <td className="py-3 px-4 text-right">
                                                        {user.role !== "admin" && (
                                                            <div className="flex items-center justify-end gap-1">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => handleBanToggle(user)}
                                                                    disabled={actionLoading === user.id}
                                                                    className={user.isBanned ? "text-green-400 hover:text-green-300" : "text-amber-400 hover:text-amber-300"}
                                                                >
                                                                    {user.isBanned ? <ShieldCheck className="h-4 w-4" /> : <ShieldBan className="h-4 w-4" />}
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => setDeleteTarget(user)}
                                                                    disabled={actionLoading === user.id}
                                                                    className="text-destructive hover:text-destructive"
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile: Card layout */}
                            <div className="md:hidden divide-y divide-border/30">
                                {users.map((user) => {
                                    const initials = user.name?.split(" ").map(n => n[0]).join("").toUpperCase() || "U";
                                    return (
                                        <div key={user.id} className="p-4 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="h-10 w-10">
                                                        <AvatarFallback className="bg-primary/20 text-primary text-sm">
                                                            {initials}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div>
                                                        <p className="font-medium text-sm">{user.name}</p>
                                                        <p className="text-xs text-muted-foreground">{user.email}</p>
                                                    </div>
                                                </div>
                                                {user.isBanned ? (
                                                    <Badge variant="destructive" className="text-xs">Banned</Badge>
                                                ) : (
                                                    <Badge variant="secondary" className="text-xs">Active</Badge>
                                                )}
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                                    {user.role === "admin" && (
                                                        <Badge variant="outline" className="text-[10px] px-1 py-0 text-amber-400 border-amber-400/30">Admin</Badge>
                                                    )}
                                                    <span>{user._count.projects} projects</span>
                                                    <span>{user._count.assignedTasks} tasks</span>
                                                </div>
                                                {user.role !== "admin" && (
                                                    <div className="flex items-center gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleBanToggle(user)}
                                                            disabled={actionLoading === user.id}
                                                            className={user.isBanned ? "text-green-400 hover:text-green-300" : "text-amber-400 hover:text-amber-300"}
                                                        >
                                                            {user.isBanned ? <ShieldCheck className="h-4 w-4" /> : <ShieldBan className="h-4 w-4" />}
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => setDeleteTarget(user)}
                                                            disabled={actionLoading === user.id}
                                                            className="text-destructive hover:text-destructive"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                        Showing {(pagination.page - 1) * pagination.limit + 1}-{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} users
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage(pagination.page - 1)}
                            disabled={pagination.page <= 1}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <span className="text-sm">Page {pagination.page} of {pagination.totalPages}</span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage(pagination.page + 1)}
                            disabled={pagination.page >= pagination.totalPages}
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete User</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to permanently delete <strong>{deleteTarget?.name}</strong> ({deleteTarget?.email})?
                            This will remove all their data including projects, tasks, and comments. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Delete User
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
