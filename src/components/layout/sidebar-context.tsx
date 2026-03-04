"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { usePathname } from "next/navigation";

interface SidebarContextType {
    open: boolean;
    setOpen: (open: boolean) => void;
    toggle: () => void;
}

const SidebarContext = createContext<SidebarContextType>({
    open: false,
    setOpen: () => {},
    toggle: () => {},
});

export function SidebarProvider({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();

    // Auto-close sidebar on navigation (mobile)
    useEffect(() => {
        setOpen(false);
    }, [pathname]);

    const toggle = useCallback(() => setOpen(prev => !prev), []);

    return (
        <SidebarContext.Provider value={{ open, setOpen, toggle }}>
            {children}
        </SidebarContext.Provider>
    );
}

export function useSidebar() {
    return useContext(SidebarContext);
}
