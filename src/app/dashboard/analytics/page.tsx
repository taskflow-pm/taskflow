"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    CheckSquare, Clock, AlertTriangle, FolderKanban, Loader2,
    TrendingUp, Users
} from "lucide-react";
import dynamic from "next/dynamic";

const BarChart = dynamic(() => import("recharts").then(m => m.BarChart), { ssr: false });
const Bar = dynamic(() => import("recharts").then(m => m.Bar), { ssr: false });
const XAxis = dynamic(() => import("recharts").then(m => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import("recharts").then(m => m.YAxis), { ssr: false });
const Tooltip = dynamic(() => import("recharts").then(m => m.Tooltip), { ssr: false });
const ResponsiveContainer = dynamic(() => import("recharts").then(m => m.ResponsiveContainer), { ssr: false });
const PieChart = dynamic(() => import("recharts").then(m => m.PieChart), { ssr: false });
const Pie = dynamic(() => import("recharts").then(m => m.Pie), { ssr: false });
const Cell = dynamic(() => import("recharts").then(m => m.Cell), { ssr: false });
const AreaChart = dynamic(() => import("recharts").then(m => m.AreaChart), { ssr: false });
const Area = dynamic(() => import("recharts").then(m => m.Area), { ssr: false });
const CartesianGrid = dynamic(() => import("recharts").then(m => m.CartesianGrid), { ssr: false });

interface Analytics {
    totalTasks: number;
    completedTasks: number;
    overdueTasks: number;
    totalProjects: number;
    statusCounts: Record<string, number>;
    priorityCounts: Record<string, number>;
    memberStats: { name: string; total: number; done: number }[];
    dailyData: { date: string; created: number; completed: number }[];
    projectStats: { id: string; name: string; taskCount: number; doneCount: number; memberCount: number }[];
}

const STATUS_COLORS = ["#6366f1", "#f59e0b", "#8b5cf6", "#10b981"];
const PRIORITY_COLORS = { urgent: "#ef4444", high: "#f97316", medium: "#eab308", low: "#3b82f6" };

export default function AnalyticsPage() {
    const [data, setData] = useState<Analytics | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("/api/analytics")
            .then(r => {
                if (!r.ok) throw new Error("Failed");
                return r.json();
            })
            .then(d => setData(d))
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!data) return <p className="text-muted-foreground">Failed to load analytics</p>;

    const completionRate = data.totalTasks > 0
        ? Math.round((data.completedTasks / data.totalTasks) * 100)
        : 0;

    const statusData = [
        { name: "To Do", value: data.statusCounts.todo, fill: "#6366f1" },
        { name: "In Progress", value: data.statusCounts.in_progress, fill: "#f59e0b" },
        { name: "Review", value: data.statusCounts.review, fill: "#8b5cf6" },
        { name: "Done", value: data.statusCounts.done, fill: "#10b981" },
    ].filter(s => s.value > 0);

    const priorityData = [
        { name: "Urgent", value: data.priorityCounts.urgent, fill: PRIORITY_COLORS.urgent },
        { name: "High", value: data.priorityCounts.high, fill: PRIORITY_COLORS.high },
        { name: "Medium", value: data.priorityCounts.medium, fill: PRIORITY_COLORS.medium },
        { name: "Low", value: data.priorityCounts.low, fill: PRIORITY_COLORS.low },
    ].filter(p => p.value > 0);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">Analytics</h1>
                <p className="text-muted-foreground">Overview of your project performance</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: "Total Tasks", value: data.totalTasks, icon: CheckSquare, color: "text-blue-400" },
                    { label: "Completion Rate", value: `${completionRate}%`, icon: TrendingUp, color: "text-green-400" },
                    { label: "Overdue", value: data.overdueTasks, icon: AlertTriangle, color: "text-red-400" },
                    { label: "Projects", value: data.totalProjects, icon: FolderKanban, color: "text-purple-400" },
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

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Task Trend */}
                <Card className="bg-card/50 border-border/50">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Task Activity (30 days)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={220}>
                            <AreaChart data={data.dailyData}>
                                <defs>
                                    <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis
                                    dataKey="date" tick={{ fontSize: 10, fill: "#888" }}
                                    tickFormatter={(d) => new Date(d).toLocaleDateString("en", { month: "short", day: "numeric" })}
                                    interval={6}
                                />
                                <YAxis tick={{ fontSize: 10, fill: "#888" }} allowDecimals={false} />
                                <Tooltip
                                    contentStyle={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: 8, fontSize: 12 }}
                                    labelFormatter={(d) => new Date(d).toLocaleDateString()}
                                />
                                <Area type="monotone" dataKey="created" stroke="#6366f1" fill="url(#colorCreated)" name="Created" />
                                <Area type="monotone" dataKey="completed" stroke="#10b981" fill="url(#colorCompleted)" name="Completed" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Status Distribution */}
                <Card className="bg-card/50 border-border/50">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Status Distribution</CardTitle>
                    </CardHeader>
                    <CardContent className="flex items-center justify-center">
                        {statusData.length > 0 ? (
                            <div className="flex items-center gap-6">
                                <ResponsiveContainer width={180} height={180}>
                                    <PieChart>
                                        <Pie
                                            data={statusData}
                                            cx="50%" cy="50%"
                                            innerRadius={50} outerRadius={75}
                                            paddingAngle={3}
                                            dataKey="value"
                                        >
                                            {statusData.map((entry, i) => (
                                                <Cell key={entry.name} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: 8, fontSize: 12 }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="space-y-2">
                                    {statusData.map((s) => (
                                        <div key={s.name} className="flex items-center gap-2 text-sm">
                                            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s.fill }} />
                                            <span className="text-muted-foreground">{s.name}</span>
                                            <span className="font-medium ml-auto">{s.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <p className="text-muted-foreground text-sm py-12">No tasks yet</p>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Second Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Priority Breakdown */}
                <Card className="bg-card/50 border-border/50">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Priority Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {priorityData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={200}>
                                <BarChart data={priorityData} layout="vertical">
                                    <XAxis type="number" tick={{ fontSize: 10, fill: "#888" }} allowDecimals={false} />
                                    <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#ccc" }} width={60} />
                                    <Tooltip
                                        contentStyle={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: 8, fontSize: 12 }}
                                    />
                                    <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={20}>
                                        {priorityData.map((entry) => (
                                            <Cell key={entry.name} fill={entry.fill} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-muted-foreground text-sm py-12 text-center">No tasks yet</p>
                        )}
                    </CardContent>
                </Card>

                {/* Team Workload */}
                <Card className="bg-card/50 border-border/50">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <Users className="h-4 w-4" /> Team Workload
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {data.memberStats.length > 0 ? (
                            <div className="space-y-3">
                                {data.memberStats.map((m) => {
                                    const pct = m.total > 0 ? Math.round((m.done / m.total) * 100) : 0;
                                    return (
                                        <div key={m.name} className="space-y-1">
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="font-medium">{m.name}</span>
                                                <span className="text-xs text-muted-foreground">
                                                    {m.done}/{m.total} done ({pct}%)
                                                </span>
                                            </div>
                                            <div className="w-full bg-muted rounded-full h-2">
                                                <div
                                                    className="h-2 rounded-full transition-all bg-gradient-to-r from-primary to-purple-400"
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-muted-foreground text-sm py-12 text-center">No assignments yet</p>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Project Progress */}
            {data.projectStats.length > 0 && (
                <Card className="bg-card/50 border-border/50">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Project Progress</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={Math.max(150, data.projectStats.length * 40)}>
                            <BarChart data={data.projectStats} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                                <XAxis type="number" tick={{ fontSize: 10, fill: "#888" }} allowDecimals={false} />
                                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#ccc" }} width={120} />
                                <Tooltip
                                    contentStyle={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: 8, fontSize: 12 }}
                                />
                                <Bar dataKey="doneCount" fill="#10b981" name="Completed" radius={[0, 4, 4, 0]} barSize={16} />
                                <Bar dataKey="taskCount" fill="#6366f1" name="Total" radius={[0, 4, 4, 0]} barSize={16} opacity={0.4} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
