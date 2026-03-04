"use client";

import { Menu, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSidebar } from "./sidebar-context";

interface MobileHeaderProps {
    title?: string;
}

export function MobileHeader({ title = "TaskFlow" }: MobileHeaderProps) {
    const { toggle } = useSidebar();

    return (
        <div className="md:hidden sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border/50 px-4 py-3 flex items-center gap-3">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggle}>
                <Menu className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-primary rounded-md flex items-center justify-center">
                    <LayoutDashboard className="h-3 w-3 text-primary-foreground" />
                </div>
                <span className="font-semibold text-sm">{title}</span>
            </div>
        </div>
    );
}
