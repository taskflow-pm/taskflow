"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, FolderKanban, CheckSquare, UserPlus, ShieldBan } from "lucide-react";

interface Stats {
    totalUsers: number;
    newUsersWeek: number;
    bannedUsers: number;
    totalProjects: number;
    totalTasks: number;
    recentUsers: {
        id: string;
        name: string;
        email: string;
        role: string;
        isBanned: boolean;
        createdAt: string;
        _count: { projects: number };
    }[];
}

export default function AdminDashboardPage() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("/api/admin/stats")
            .then((r) => r.json())
            .then(setStats)
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    if (!stats) return null;

    const statCards = [
        { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-blue-400" },
        { label: "New Users (7d)", value: stats.newUsersWeek, icon: UserPlus, color: "text-green-400" },
        { label: "Banned Users", value: stats.bannedUsers, icon: ShieldBan, color: "text-red-400" },
        { label: "Total Projects", value: stats.totalProjects, icon: FolderKanban, color: "text-amber-400" },
        { label: "Total Tasks", value: stats.totalTasks, icon: CheckSquare, color: "text-purple-400" },
    ];

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold">Admin Dashboard</h1>
                <p className="text-muted-foreground">Platform overview and statistics</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {statCards.map((stat, i) => (
                    <Card key={i} className="bg-card/50 border-border/50">
                        <CardContent className="p-4 flex items-center gap-4">
                            <div className={`p-2 rounded-lg bg-background ${stat.color}`}>
                                <stat.icon className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold">{stat.value}</p>
                                <p className="text-xs text-muted-foreground">{stat.label}</p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Recent Signups */}
            <Card className="bg-card/50 border-border/50">
                <CardHeader>
                    <CardTitle className="text-lg">Recent Signups</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-border/50">
                                    <th className="text-left py-3 px-2 text-muted-foreground font-medium">Name</th>
                                    <th className="text-left py-3 px-2 text-muted-foreground font-medium">Email</th>
                                    <th className="text-left py-3 px-2 text-muted-foreground font-medium">Projects</th>
                                    <th className="text-left py-3 px-2 text-muted-foreground font-medium">Status</th>
                                    <th className="text-left py-3 px-2 text-muted-foreground font-medium">Joined</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.recentUsers.map((user) => (
                                    <tr key={user.id} className="border-b border-border/30">
                                        <td className="py-3 px-2 font-medium">{user.name}</td>
                                        <td className="py-3 px-2 text-muted-foreground">{user.email}</td>
                                        <td className="py-3 px-2">{user._count.projects}</td>
                                        <td className="py-3 px-2">
                                            {user.isBanned ? (
                                                <Badge variant="destructive" className="text-xs">Banned</Badge>
                                            ) : (
                                                <Badge variant="secondary" className="text-xs">Active</Badge>
                                            )}
                                        </td>
                                        <td className="py-3 px-2 text-muted-foreground">
                                            {new Date(user.createdAt).toLocaleDateString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
