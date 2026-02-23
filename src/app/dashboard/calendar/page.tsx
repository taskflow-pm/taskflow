"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    ChevronLeft, ChevronRight, Loader2, Calendar as CalendarIcon
} from "lucide-react";

interface CalendarTask {
    id: string;
    title: string;
    dueDate: string;
    status: string;
    priority: string;
    projectSlug: string;
    projectName: string;
}

interface CalendarProject {
    id: string;
    name: string;
    slug: string;
    startDate: string | null;
    dueDate: string | null;
}

const MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const priorityColors: Record<string, string> = {
    urgent: "bg-red-500/20 text-red-400 border-red-500/30",
    high: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    low: "bg-blue-500/20 text-blue-400 border-blue-500/30",
};

const statusDot: Record<string, string> = {
    todo: "bg-muted-foreground",
    in_progress: "bg-amber-400",
    review: "bg-purple-400",
    done: "bg-green-400",
};

export default function CalendarPage() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [tasks, setTasks] = useState<CalendarTask[]>([]);
    const [projects, setProjects] = useState<CalendarProject[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);

    useEffect(() => {
        Promise.all([
            fetch("/api/projects").then(r => r.json()),
        ]).then(([projectData]) => {
            const allProjects: CalendarProject[] = [];
            const allTasks: CalendarTask[] = [];

            if (Array.isArray(projectData)) {
                projectData.forEach((p: any) => {
                    allProjects.push({
                        id: p.id, name: p.name, slug: p.slug,
                        startDate: p.startDate, dueDate: p.dueDate,
                    });
                });
            }

            // Fetch tasks for each project
            Promise.all(
                allProjects.map(p =>
                    fetch(`/api/projects/${p.slug}`)
                        .then(r => r.json())
                        .then(data => {
                            if (data?.columns) {
                                data.columns.forEach((col: any) => {
                                    col.tasks?.forEach((t: any) => {
                                        if (t.dueDate) {
                                            allTasks.push({
                                                id: t.id, title: t.title, dueDate: t.dueDate,
                                                status: t.status, priority: t.priority,
                                                projectSlug: p.slug, projectName: p.name,
                                            });
                                        }
                                    });
                                });
                            }
                        })
                        .catch(() => { })
                )
            ).then(() => {
                setTasks(allTasks);
                setProjects(allProjects);
                setLoading(false);
            });
        }).catch(() => setLoading(false));
    }, []);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
    const goToday = () => setCurrentDate(new Date());

    const getTasksForDate = (dateStr: string) => {
        return tasks.filter(t => t.dueDate?.startsWith(dateStr));
    };

    const getProjectEventsForDate = (dateStr: string) => {
        return projects.filter(p =>
            (p.startDate && p.startDate.startsWith(dateStr)) ||
            (p.dueDate && p.dueDate.startsWith(dateStr))
        );
    };

    // Calendar grid
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    const selectedTasks = selectedDate ? getTasksForDate(selectedDate) : [];
    const selectedProjectEvents = selectedDate ? getProjectEventsForDate(selectedDate) : [];

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Calendar</h1>
                    <p className="text-muted-foreground">View all deadlines at a glance</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">
                {/* Calendar */}
                <Card className="bg-card/50 border-border/50">
                    <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-lg">
                                {MONTHS[month]} {year}
                            </CardTitle>
                            <div className="flex items-center gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevMonth}>
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="sm" className="h-8 px-3 text-xs" onClick={goToday}>
                                    Today
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextMonth}>
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {/* Day headers */}
                        <div className="grid grid-cols-7 mb-1">
                            {DAYS.map(d => (
                                <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2">
                                    {d}
                                </div>
                            ))}
                        </div>

                        {/* Calendar cells */}
                        <div className="grid grid-cols-7 gap-px">
                            {cells.map((day, i) => {
                                if (day === null) return <div key={`e-${i}`} className="min-h-[80px]" />;

                                const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                                const dayTasks = getTasksForDate(dateStr);
                                const dayProjects = getProjectEventsForDate(dateStr);
                                const isToday = dateStr === todayStr;
                                const isSelected = dateStr === selectedDate;
                                const hasEvents = dayTasks.length > 0 || dayProjects.length > 0;

                                return (
                                    <button
                                        key={dateStr}
                                        type="button"
                                        onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                                        className={`min-h-[80px] p-1.5 rounded-lg text-left transition-colors border ${isSelected
                                                ? "border-primary bg-primary/5"
                                                : isToday
                                                    ? "border-primary/30 bg-primary/5"
                                                    : "border-transparent hover:bg-accent/30"
                                            }`}
                                    >
                                        <div className={`text-xs font-medium mb-1 ${isToday ? "text-primary" : ""}`}>
                                            {day}
                                        </div>
                                        <div className="space-y-0.5">
                                            {dayTasks.slice(0, 2).map(t => (
                                                <div
                                                    key={t.id}
                                                    className={`text-[9px] px-1 py-0.5 rounded truncate border ${priorityColors[t.priority] || priorityColors.medium}`}
                                                >
                                                    <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${statusDot[t.status] || statusDot.todo}`} />
                                                    {t.title}
                                                </div>
                                            ))}
                                            {dayTasks.length > 2 && (
                                                <div className="text-[9px] text-muted-foreground px-1">
                                                    +{dayTasks.length - 2} more
                                                </div>
                                            )}
                                            {dayProjects.map(p => (
                                                <div key={p.id} className="text-[9px] px-1 py-0.5 rounded bg-purple-500/10 text-purple-400 truncate border border-purple-500/20">
                                                    📅 {p.name}
                                                </div>
                                            ))}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* Sidebar: selected date details */}
                <div className="space-y-4">
                    <Card className="bg-card/50 border-border/50">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <CalendarIcon className="h-4 w-4" />
                                {selectedDate
                                    ? new Date(selectedDate + "T00:00:00").toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })
                                    : "Select a date"
                                }
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {!selectedDate ? (
                                <p className="text-sm text-muted-foreground py-4">
                                    Click on a date to see tasks and events
                                </p>
                            ) : selectedTasks.length === 0 && selectedProjectEvents.length === 0 ? (
                                <p className="text-sm text-muted-foreground py-4">
                                    No tasks or events on this date
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {selectedProjectEvents.map(p => (
                                        <Link key={p.id} href={`/dashboard/projects/${p.slug}`}>
                                            <div className="p-2 rounded-lg bg-purple-500/5 border border-purple-500/20 hover:bg-purple-500/10 mb-2">
                                                <p className="text-sm font-medium text-purple-400">{p.name}</p>
                                                <p className="text-[10px] text-muted-foreground">
                                                    {p.startDate?.startsWith(selectedDate) ? "📅 Start date" : "🏁 Due date"}
                                                </p>
                                            </div>
                                        </Link>
                                    ))}
                                    {selectedTasks.map(t => (
                                        <Link key={t.id} href={`/dashboard/projects/${t.projectSlug}`}>
                                            <div className="flex items-start gap-2 p-2 rounded-lg hover:bg-accent/30 mb-1">
                                                <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${statusDot[t.status] || statusDot.todo}`} />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium truncate">{t.title}</p>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <Badge variant="outline" className="text-[9px] px-1 py-0 capitalize">{t.priority}</Badge>
                                                        <span className="text-[10px] text-muted-foreground">{t.projectName}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Upcoming deadlines */}
                    <Card className="bg-card/50 border-border/50">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">📌 Upcoming Deadlines</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {(() => {
                                const upcoming = tasks
                                    .filter(t => new Date(t.dueDate) >= today && t.status !== "done")
                                    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
                                    .slice(0, 5);

                                if (upcoming.length === 0) {
                                    return <p className="text-sm text-muted-foreground">No upcoming deadlines 🎉</p>;
                                }

                                return (
                                    <div className="space-y-2">
                                        {upcoming.map(t => (
                                            <Link key={t.id} href={`/dashboard/projects/${t.projectSlug}`}>
                                                <div className="flex items-center gap-2 p-1.5 rounded hover:bg-accent/30">
                                                    <span className={`w-1.5 h-1.5 rounded-full ${statusDot[t.status]}`} />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-xs font-medium truncate">{t.title}</p>
                                                    </div>
                                                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                                                        {new Date(t.dueDate).toLocaleDateString("en", { month: "short", day: "numeric" })}
                                                    </span>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                );
                            })()}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
