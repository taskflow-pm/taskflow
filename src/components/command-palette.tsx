"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
    FolderKanban, CheckSquare, User, Search, ArrowRight,
    Loader2, Settings, Bell, Star, Plus, LayoutDashboard
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchResult {
    projects: { id: string; name: string; slug: string; status: string }[];
    tasks: {
        id: string; title: string; status: string; priority: string;
        column: { name: string; project: { slug: string; name: string } };
    }[];
    members: { id: string; name: string; email: string }[];
}

const quickActions = [
    { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
    { label: "New Project", icon: Plus, href: "/dashboard/projects/new" },
    { label: "All Projects", icon: FolderKanban, href: "/dashboard/projects" },
    { label: "Favorites", icon: Star, href: "/dashboard/favorites" },
    { label: "Notifications", icon: Bell, href: "/dashboard/notifications" },
    { label: "Settings", icon: Settings, href: "/dashboard/settings" },
];

const priorityColors: Record<string, string> = {
    urgent: "text-red-400",
    high: "text-orange-400",
    medium: "text-yellow-400",
    low: "text-blue-400",
};

export function CommandPalette() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<SearchResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();
    const debounceRef = useRef<NodeJS.Timeout | null>(null);

    // ⌘K / Ctrl+K to toggle
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, []);

    useEffect(() => {
        if (open) {
            setTimeout(() => inputRef.current?.focus(), 50);
            setQuery("");
            setResults(null);
            setSelectedIndex(0);
        }
    }, [open]);

    const search = useCallback((q: string) => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (q.length < 2) { setResults(null); setLoading(false); return; }
        setLoading(true);
        debounceRef.current = setTimeout(() => {
            fetch(`/api/search?q=${encodeURIComponent(q)}`)
                .then(r => r.json())
                .then(data => { setResults(data); setSelectedIndex(0); })
                .catch(() => { })
                .finally(() => setLoading(false));
        }, 250);
    }, []);

    const handleChange = (val: string) => {
        setQuery(val);
        search(val);
    };

    // Build flat list of navigable items
    const getItems = () => {
        const items: { label: string; sub: string; href: string; icon: typeof FolderKanban }[] = [];

        if (!query) {
            quickActions.forEach(a => items.push({ label: a.label, sub: "Quick action", href: a.href, icon: a.icon }));
            return items;
        }

        if (results) {
            results.projects.forEach(p => items.push({
                label: p.name, sub: `Project · ${p.status}`, href: `/dashboard/projects/${p.slug}`, icon: FolderKanban,
            }));
            results.tasks.forEach(t => items.push({
                label: t.title,
                sub: `${t.column.project.name} · ${t.column.name}`,
                href: `/dashboard/projects/${t.column.project.slug}`,
                icon: CheckSquare,
            }));
            results.members.forEach(m => items.push({
                label: m.name, sub: m.email, href: "#", icon: User,
            }));
        }

        // Filter quick actions by query too
        quickActions
            .filter(a => a.label.toLowerCase().includes(query.toLowerCase()))
            .forEach(a => items.push({ label: a.label, sub: "Quick action", href: a.href, icon: a.icon }));

        return items;
    };

    const items = getItems();

    const handleSelect = (href: string) => {
        if (href === "#") return;
        router.push(href);
        setOpen(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setSelectedIndex(i => Math.min(i + 1, items.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSelectedIndex(i => Math.max(i - 1, 0));
        } else if (e.key === "Enter" && items[selectedIndex]) {
            e.preventDefault();
            handleSelect(items[selectedIndex].href);
        }
    };

    if (!open) return null;

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
                onClick={() => setOpen(false)}
            />

            {/* Palette */}
            <div className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-[560px] z-[101]">
                <div className="bg-popover border border-border rounded-xl shadow-2xl overflow-hidden">
                    {/* Search Input */}
                    <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50">
                        <Search className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <input
                            ref={inputRef}
                            type="text"
                            value={query}
                            onChange={(e) => handleChange(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Search projects, tasks, members..."
                            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                        />
                        {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                        <kbd className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                            ESC
                        </kbd>
                    </div>

                    {/* Results */}
                    <div className="max-h-[320px] overflow-y-auto p-1.5">
                        {items.length === 0 && query.length >= 2 && !loading && (
                            <div className="text-center text-sm text-muted-foreground py-8">
                                No results for &quot;{query}&quot;
                            </div>
                        )}

                        {items.map((item, i) => (
                            <button
                                key={`${item.href}-${i}`}
                                type="button"
                                className={cn(
                                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors",
                                    i === selectedIndex ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"
                                )}
                                onClick={() => handleSelect(item.href)}
                                onMouseEnter={() => setSelectedIndex(i)}
                            >
                                <item.icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{item.label}</p>
                                    <p className="text-[11px] text-muted-foreground truncate">{item.sub}</p>
                                </div>
                                <ArrowRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100" />
                            </button>
                        ))}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center gap-4 px-4 py-2 border-t border-border/50 text-[10px] text-muted-foreground">
                        <span>↑↓ Navigate</span>
                        <span>↵ Select</span>
                        <span>esc Close</span>
                        <span className="ml-auto">⌘K to toggle</span>
                    </div>
                </div>
            </div>
        </>
    );
}
