"use client";

import { useEffect, useState, useCallback } from "react";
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
    const [users, setUsers] = useState<UserItem[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 });
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<UserItem | null>(null);

    const fetchUsers = useCallback(async (page: number, searchQuery: string) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), limit: "20" });
            if (searchQuery) params.set("search", searchQuery);
            const res = await fetch(`/api/admin/users?${params}`);
            const data = await res.json();
            setUsers(data.users || []);
            setPagination(data.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 });
        } catch {
            toast.error("Failed to load users");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers(1, "");
    }, [fetchUsers]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchUsers(1, search);
        }, 300);
        return () => clearTimeout(timeout);
    }, [search, fetchUsers]);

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
            fetchUsers(pagination.page, search);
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
            fetchUsers(pagination.page, search);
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
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : users.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">No users found</div>
                    ) : (
                        <div className="overflow-x-auto">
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
                            onClick={() => fetchUsers(pagination.page - 1, search)}
                            disabled={pagination.page <= 1}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <span className="text-sm">Page {pagination.page} of {pagination.totalPages}</span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => fetchUsers(pagination.page + 1, search)}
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
