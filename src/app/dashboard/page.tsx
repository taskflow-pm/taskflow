"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    FolderKanban, CheckSquare, Users, Plus, ArrowRight,
    Clock, Rocket, Pause, CheckCircle
} from "lucide-react";

interface Project {
    id: string;
    name: string;
    description: string | null;
    slug: string;
    status: string;
    createdAt: string;
    startDate: string | null;
    dueDate: string | null;
    _count: { columns: number; members: number };
    members: { role: string }[];
    category: { id: string; name: string; color: string } | null;
}

const statusConfig: Record<string, { label: string; icon: typeof Clock; color: string }> = {
    planning: { label: "Planning", icon: Clock, color: "text-blue-400" },
    in_progress: { label: "In Progress", icon: Rocket, color: "text-amber-400" },
    on_hold: { label: "On Hold", icon: Pause, color: "text-orange-400" },
    completed: { label: "Completed", icon: CheckCircle, color: "text-green-400" },
};

export default function DashboardPage() {
    const { data: session } = useSession();
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("/api/projects")
            .then((r) => r.json())
            .then((data) => { setProjects(Array.isArray(data) ? data : []); })
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    const statusCounts = {
        planning: projects.filter(p => p.status === "planning").length,
        in_progress: projects.filter(p => p.status === "in_progress").length,
        on_hold: projects.filter(p => p.status === "on_hold").length,
        completed: projects.filter(p => p.status === "completed").length,
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold">Dashboard</h1>
                <p className="text-muted-foreground">
                    Welcome back, {session?.user?.name} 👋
                </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: "Total Projects", value: projects.length, icon: FolderKanban, color: "text-blue-400" },
                    { label: "In Progress", value: statusCounts.in_progress, icon: Rocket, color: "text-amber-400" },
                    { label: "Completed", value: statusCounts.completed, icon: CheckCircle, color: "text-green-400" },
                    { label: "On Hold", value: statusCounts.on_hold, icon: Pause, color: "text-orange-400" },
                ].map((stat, i) => (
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

            {/* Projects */}
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold">Your Projects</h2>
                    <Button asChild size="sm">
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
                                <Link href="/dashboard/projects/new">
                                    <Plus className="h-4 w-4 mr-2" /> Create Project
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {projects.map((project) => {
                            const sc = statusConfig[project.status] || statusConfig.planning;
                            const StatusIcon = sc.icon;
                            return (
                                <Link key={project.id} href={`/dashboard/projects/${project.slug}`}>
                                    <Card className="bg-card/50 border-border/50 hover:border-primary/30 hover:bg-card/80 cursor-pointer group h-full">
                                        <CardHeader className="pb-3">
                                            <div className="flex items-start justify-between">
                                                <CardTitle className="text-base group-hover:text-primary transition-colors">
                                                    {project.name}
                                                </CardTitle>
                                                <div className="flex items-center gap-1.5">
                                                    <StatusIcon className={`h-3.5 w-3.5 ${sc.color}`} />
                                                    <span className={`text-xs ${sc.color}`}>{sc.label}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                                                {project.category && (
                                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0" style={{
                                                        borderColor: project.category.color + "40",
                                                        color: project.category.color
                                                    }}>
                                                        {project.category.name}
                                                    </Badge>
                                                )}
                                                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 capitalize">
                                                    {project.members[0]?.role || "member"}
                                                </Badge>
                                            </div>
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
                                                    {project.dueDate && (
                                                        <span className="flex items-center gap-1">
                                                            📅 {new Date(project.dueDate).toLocaleDateString()}
                                                        </span>
                                                    )}
                                                </div>
                                                <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </div>
                                        </CardContent>
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
