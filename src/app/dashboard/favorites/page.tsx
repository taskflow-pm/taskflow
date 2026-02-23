"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Star, FolderKanban, Users, ArrowRight, X } from "lucide-react";
import { toast } from "sonner";

interface FavoriteItem {
    id: string;
    project: {
        id: string;
        name: string;
        description: string | null;
        slug: string;
        status: string;
        owner: { id: string; name: string };
        _count: { columns: number; members: number };
        category: { id: string; name: string; color: string } | null;
    };
}

const statusLabels: Record<string, string> = {
    planning: "📋 Planning",
    in_progress: "🚀 In Progress",
    on_hold: "⏸️ On Hold",
    completed: "✅ Completed",
};

export default function FavoritesPage() {
    const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchFavorites = () => {
        fetch("/api/bookmarks")
            .then((r) => r.json())
            .then((data) => setFavorites(Array.isArray(data) ? data : []))
            .catch(() => { })
            .finally(() => setLoading(false));
    };

    useEffect(() => { fetchFavorites(); }, []);

    const removeFavorite = async (projectId: string) => {
        await fetch("/api/bookmarks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ projectId }),
        });
        toast.success("Removed from favorites");
        fetchFavorites();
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
            <div>
                <h1 className="text-2xl font-bold">Favorites</h1>
                <p className="text-muted-foreground">Your starred projects for quick access</p>
            </div>

            {favorites.length === 0 ? (
                <Card className="text-center py-12 bg-card/50 border-border/50">
                    <CardContent>
                        <Star className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                        <CardTitle className="mb-2 text-lg">No favorites yet</CardTitle>
                        <CardDescription>
                            Star projects from the board to add them here for quick access
                        </CardDescription>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {favorites.map((fav) => (
                        <Card key={fav.id} className="bg-card/50 border-border/50 hover:border-primary/30 group">
                            <CardHeader className="pb-3">
                                <div className="flex items-start justify-between">
                                    <Link href={`/dashboard/projects/${fav.project.slug}`}>
                                        <CardTitle className="text-base group-hover:text-primary transition-colors cursor-pointer">
                                            {fav.project.name}
                                        </CardTitle>
                                    </Link>
                                    <Button
                                        variant="ghost" size="icon" className="h-7 w-7"
                                        onClick={() => removeFavorite(fav.project.id)}
                                        title="Remove from favorites"
                                    >
                                        <X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                                    </Button>
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-muted-foreground">
                                        {statusLabels[fav.project.status] || fav.project.status}
                                    </span>
                                    {fav.project.category && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded-full border"
                                            style={{
                                                borderColor: fav.project.category.color + "40",
                                                color: fav.project.category.color
                                            }}>
                                            {fav.project.category.name}
                                        </span>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent className="pt-0">
                                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                        <Users className="h-3 w-3" /> {fav.project._count.members}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <FolderKanban className="h-3 w-3" /> {fav.project._count.columns} cols
                                    </span>
                                    <Link href={`/dashboard/projects/${fav.project.slug}`} className="ml-auto">
                                        <ArrowRight className="h-3 w-3" />
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
