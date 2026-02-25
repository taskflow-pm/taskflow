"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, BellOff, Check, CheckCheck, Users, ClipboardCheck, MessageSquare, Clock, AlertCircle, AtSign } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

interface NotificationType {
    id: string;
    title: string;
    message: string;
    type: string;
    read: boolean;
    createdAt: string;
}

const typeIcons: Record<string, typeof Bell> = {
    task_assigned: ClipboardCheck,
    project_invite: Users,
    comment_added: MessageSquare,
    mention: AtSign,
    due_date_reminder: Clock,
    task_overdue: AlertCircle,
};

export default function NotificationsPage() {
    const [notifications, setNotifications] = useState<NotificationType[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchNotifications = () => {
        fetch("/api/notifications")
            .then((r) => r.json())
            .then((data) => setNotifications(Array.isArray(data) ? data : []))
            .catch(() => { })
            .finally(() => setLoading(false));
    };

    useEffect(() => { fetchNotifications(); }, []);

    const markAsRead = async (id: string) => {
        await fetch("/api/notifications", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id }),
        });
        fetchNotifications();
    };

    const markAllRead = async () => {
        await fetch("/api/notifications", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ markAllRead: true }),
        });
        toast.success("All marked as read");
        fetchNotifications();
    };

    const unreadCount = notifications.filter((n) => !n.read).length;

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-2xl">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Notifications</h1>
                    <p className="text-muted-foreground">
                        {unreadCount > 0 ? `${unreadCount} unread` : "All caught up!"}
                    </p>
                </div>
                {unreadCount > 0 && (
                    <Button variant="outline" size="sm" onClick={markAllRead}>
                        <CheckCheck className="h-4 w-4 mr-1" /> Mark all read
                    </Button>
                )}
            </div>

            {notifications.length === 0 ? (
                <Card className="text-center py-12 bg-card/50 border-border/50">
                    <CardContent>
                        <BellOff className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                        <CardTitle className="mb-2 text-lg">No notifications</CardTitle>
                        <p className="text-sm text-muted-foreground">
                            You&apos;ll be notified when tasks are assigned or you&apos;re added to projects
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-2">
                    {notifications.map((n) => {
                        const Icon = typeIcons[n.type] || Bell;
                        return (
                            <div
                                key={n.id}
                                className={`flex items-start gap-3 p-4 rounded-lg border transition-colors ${n.read
                                        ? "bg-card/30 border-border/30"
                                        : "bg-card/60 border-primary/20 hover:border-primary/40"
                                    }`}
                            >
                                <div className={`p-2 rounded-lg ${n.read ? "bg-muted/50" : "bg-primary/10"}`}>
                                    <Icon className={`h-4 w-4 ${n.read ? "text-muted-foreground" : "text-primary"}`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-medium">{n.title}</p>
                                        {!n.read && (
                                            <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                                    <p className="text-xs text-muted-foreground/60 mt-1">
                                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                                    </p>
                                </div>
                                {!n.read && (
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => markAsRead(n.id)}>
                                        <Check className="h-3.5 w-3.5" />
                                    </Button>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
