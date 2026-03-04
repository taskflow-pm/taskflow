"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
    LayoutDashboard, FolderKanban, Star, Bell, Settings,
    LogOut, Plus, ChevronDown, User, BarChart2, Calendar, Shield
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useSidebar } from "./sidebar-context";

const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
    { href: "/dashboard/analytics", label: "Analytics", icon: BarChart2 },
    { href: "/dashboard/calendar", label: "Calendar", icon: Calendar },
    { href: "/dashboard/favorites", label: "Favorites", icon: Star },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function SidebarContent() {
    const pathname = usePathname();
    const { data: session } = useSession();
    const user = session?.user;
    const initials = user?.name?.split(" ").map(n => n[0]).join("").toUpperCase() || "U";

    return (
        <>
            {/* Logo */}
            <div className="p-4 flex items-center gap-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <LayoutDashboard className="h-4 w-4 text-primary-foreground" />
                </div>
                <span className="text-lg font-bold">TaskFlow</span>
            </div>

            {/* New Project Button */}
            <div className="px-3 mb-2">
                <Button asChild className="w-full justify-start" size="sm">
                    <Link href="/dashboard/projects/new">
                        <Plus className="h-4 w-4 mr-2" />
                        New Project
                    </Link>
                </Button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                    const isActive = pathname === item.href ||
                        (item.href !== "/dashboard" && pathname?.startsWith(item.href));

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                                isActive
                                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                    : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                            )}
                        >
                            <item.icon className="h-4 w-4" />
                            {item.label}
                            {item.href === "/dashboard/notifications" && (
                                <NotificationBadge />
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Admin Link */}
            {session?.user?.role === "admin" && (
                <div className="px-3 mb-2">
                    <Link
                        href="/admin"
                        className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-amber-400 hover:bg-sidebar-accent/50 transition-colors"
                    >
                        <Shield className="h-4 w-4" />
                        Admin Panel
                    </Link>
                </div>
            )}

            {/* User Menu */}
            <div className="p-3 border-t border-sidebar-border">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors">
                            <Avatar className="h-8 w-8 flex-shrink-0">
                                <AvatarFallback className="bg-primary/20 text-primary text-xs">
                                    {initials}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0 text-left">
                                <p className="text-sm font-medium truncate">{user?.name || "User"}</p>
                                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                            </div>
                            <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuItem asChild>
                            <Link href="/dashboard/settings">
                                <Settings className="h-4 w-4 mr-2" />
                                Settings
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            onClick={() => signOut({ callbackUrl: "/" })}
                            className="text-destructive focus:text-destructive"
                        >
                            <LogOut className="h-4 w-4 mr-2" />
                            Sign Out
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </>
    );
}

export function Sidebar() {
    const { open, setOpen } = useSidebar();

    return (
        <>
            {/* Desktop sidebar */}
            <aside className="hidden md:flex fixed left-0 top-0 h-screen w-[240px] bg-sidebar border-r border-sidebar-border flex-col z-50">
                <SidebarContent />
            </aside>

            {/* Mobile sidebar */}
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetContent side="left" className="w-[240px] p-0 bg-sidebar border-sidebar-border flex flex-col" showCloseButton={false}>
                    <SheetTitle className="sr-only">Navigation</SheetTitle>
                    <SidebarContent />
                </SheetContent>
            </Sheet>
        </>
    );
}

function NotificationBadge() {
    // TODO: fetch real count
    return null;
}
