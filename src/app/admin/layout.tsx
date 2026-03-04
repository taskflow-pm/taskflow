"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, ArrowLeft, Shield, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const adminNavItems = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/users", label: "Users", icon: Users },
];

function AdminSidebarContent() {
    const pathname = usePathname();

    return (
        <>
            {/* Logo */}
            <div className="p-4 flex items-center gap-2">
                <div className="w-8 h-8 bg-destructive/20 rounded-lg flex items-center justify-center">
                    <Shield className="h-4 w-4 text-destructive" />
                </div>
                <span className="text-lg font-bold">Admin Panel</span>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 space-y-1">
                {adminNavItems.map((item) => {
                    const isActive = pathname === item.href ||
                        (item.href !== "/admin" && pathname?.startsWith(item.href));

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
                        </Link>
                    );
                })}
            </nav>

            {/* Back to App */}
            <div className="p-3 border-t border-sidebar-border">
                <Link
                    href="/dashboard"
                    className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to App
                </Link>
            </div>
        </>
    );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    // Auto-close on navigation
    useEffect(() => { setOpen(false); }, [pathname]);

    return (
        <div className="min-h-screen">
            {/* Desktop sidebar */}
            <aside className="hidden md:flex fixed left-0 top-0 h-screen w-[240px] bg-sidebar border-r border-sidebar-border flex-col z-50">
                <AdminSidebarContent />
            </aside>

            {/* Mobile sidebar */}
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetContent side="left" className="w-[240px] p-0 bg-sidebar border-sidebar-border flex flex-col" showCloseButton={false}>
                    <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
                    <AdminSidebarContent />
                </SheetContent>
            </Sheet>

            {/* Mobile header */}
            <div className="md:hidden sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border/50 px-4 py-3 flex items-center gap-3">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setOpen(true)}>
                    <Menu className="h-5 w-5" />
                </Button>
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-destructive/20 rounded-md flex items-center justify-center">
                        <Shield className="h-3 w-3 text-destructive" />
                    </div>
                    <span className="font-semibold text-sm">Admin Panel</span>
                </div>
            </div>

            <main className="md:pl-[240px]">
                <div className="p-4 md:p-6 max-w-7xl mx-auto">
                    {children}
                </div>
            </main>
        </div>
    );
}
