"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FolderKanban, Users, Plus, ArrowRight } from "lucide-react";

interface Project {
    id: string;
    name: string;
    description: string | null;
    slug: string;
    createdAt: string;
    _count: { columns: number; members: number };
    members: { role: string }[];
}

export default function ProjectsPage() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("/api/projects")
            .then((r) => r.json())
            .then((data) => setProjects(Array.isArray(data) ? data : []))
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
                        <Link key={project.id} href={`/dashboard/projects/${project.slug}`}>
                            <Card className="bg-card/50 border-border/50 hover:border-primary/30 hover:bg-card/80 cursor-pointer group h-full">
                                <CardHeader className="pb-3">
                                    <div className="flex items-start justify-between">
                                        <CardTitle className="text-base group-hover:text-primary transition-colors">
                                            {project.name}
                                        </CardTitle>
                                        <Badge variant="secondary" className="text-xs capitalize">
                                            {project.members[0]?.role || "member"}
                                        </Badge>
                                    </div>
                                    <CardDescription className="line-clamp-2 text-xs">
                                        {project.description || "No description"}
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
                                        </div>
                                        <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
