"use client";

import { useState, useEffect, useRef } from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Play, Square, Clock, Trash2, Plus } from "lucide-react";

interface TimeEntryData {
    id: string;
    startTime: string;
    endTime: string | null;
    duration: number | null;
    note: string | null;
    user: { id: string; name: string; };
}

function formatDuration(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
}

export function TimeTracker({ taskId }: { taskId: string }) {
    const [entries, setEntries] = useState<TimeEntryData[]>([]);
    const [activeTimer, setActiveTimer] = useState<TimeEntryData | null>(null);
    const [elapsed, setElapsed] = useState(0);
    const [manualMinutes, setManualMinutes] = useState("");
    const [manualNote, setManualNote] = useState("");
    const [showManual, setShowManual] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (!taskId) return;
        fetch(`/api/time-entries?taskId=${taskId}`)
            .then(r => r.json())
            .then(data => {
                setEntries(data.entries || []);
                setActiveTimer(data.activeTimer || null);
            })
            .catch(() => { });
    }, [taskId]);

    // Live timer
    useEffect(() => {
        if (activeTimer) {
            const start = new Date(activeTimer.startTime).getTime();
            const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000));
            tick();
            intervalRef.current = setInterval(tick, 1000);
        } else {
            setElapsed(0);
        }
        return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    }, [activeTimer]);

    const startTimer = async () => {
        const res = await fetch("/api/time-entries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ taskId, action: "start" }),
        });
        const data = await res.json();
        if (data.id) setActiveTimer(data);
    };

    const stopTimer = async () => {
        const res = await fetch("/api/time-entries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ taskId, action: "stop" }),
        });
        const data = await res.json();
        if (data.id) {
            setActiveTimer(null);
            setEntries(prev => [data, ...prev]);
        }
    };

    const logManual = async () => {
        const mins = parseInt(manualMinutes);
        if (!mins || mins <= 0) return;
        const res = await fetch("/api/time-entries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ taskId, action: "log", duration: mins * 60, note: manualNote || null }),
        });
        const data = await res.json();
        if (data.id) {
            setEntries(prev => [data, ...prev]);
            setManualMinutes("");
            setManualNote("");
            setShowManual(false);
        }
    };

    const deleteEntry = async (id: string) => {
        const res = await fetch(`/api/time-entries?id=${id}`, { method: "DELETE" });
        if (res.ok) setEntries(prev => prev.filter(e => e.id !== id));
    };

    const totalSeconds = entries.reduce((sum, e) => sum + (e.duration || 0), 0);

    return (
        <div className="space-y-3">
            <Label className="flex items-center gap-2"><Clock className="h-4 w-4" /> Time Tracking</Label>

            {/* Timer Control */}
            <div className="flex items-center gap-3">
                {activeTimer ? (
                    <>
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg">
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                            <span className="text-sm font-mono font-medium text-red-400">{formatDuration(elapsed)}</span>
                        </div>
                        <Button size="sm" variant="destructive" onClick={stopTimer} className="h-8">
                            <Square className="h-3.5 w-3.5 mr-1" /> Stop
                        </Button>
                    </>
                ) : (
                    <Button size="sm" variant="outline" onClick={startTimer} className="h-8">
                        <Play className="h-3.5 w-3.5 mr-1" /> Start Timer
                    </Button>
                )}
                <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setShowManual(!showManual)}>
                    <Plus className="h-3 w-3 mr-1" /> Log Time
                </Button>
            </div>

            {/* Manual Log */}
            {showManual && (
                <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
                    <Input
                        type="number"
                        placeholder="Minutes"
                        value={manualMinutes}
                        onChange={e => setManualMinutes(e.target.value)}
                        className="w-20 h-7 text-xs"
                    />
                    <Input
                        placeholder="Note (optional)"
                        value={manualNote}
                        onChange={e => setManualNote(e.target.value)}
                        className="flex-1 h-7 text-xs"
                    />
                    <Button size="sm" className="h-7 px-3 text-xs" onClick={logManual}>Add</Button>
                </div>
            )}

            {/* Total */}
            {(entries.length > 0 || elapsed > 0) && (
                <div className="text-xs text-muted-foreground">
                    Total logged: <span className="font-medium text-foreground">{formatDuration(totalSeconds + (activeTimer ? elapsed : 0))}</span>
                </div>
            )}

            {/* Entries */}
            {entries.length > 0 && (
                <div className="space-y-1 max-h-[150px] overflow-y-auto">
                    {entries.slice(0, 10).map(entry => (
                        <div key={entry.id} className="flex items-center justify-between py-1 px-2 rounded text-xs group hover:bg-muted/30">
                            <div className="flex items-center gap-2">
                                <Clock className="h-3 w-3 text-muted-foreground" />
                                <span className="font-mono font-medium">{formatDuration(entry.duration || 0)}</span>
                                {entry.note && <span className="text-muted-foreground">— {entry.note}</span>}
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-muted-foreground">{new Date(entry.startTime).toLocaleDateString()}</span>
                                <button onClick={() => deleteEntry(entry.id)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Trash2 className="h-3 w-3 text-destructive" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
