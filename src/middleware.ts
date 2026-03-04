import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
    const isLoggedIn = !!req.auth;
    const isAuthPage = req.nextUrl.pathname.startsWith("/login") || req.nextUrl.pathname.startsWith("/signup");
    const isDashboard = req.nextUrl.pathname.startsWith("/dashboard");
    const isAdmin = req.nextUrl.pathname.startsWith("/admin");
    const isApi = req.nextUrl.pathname.startsWith("/api");

    if (isApi) return NextResponse.next();

    if (isAuthPage && isLoggedIn) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    if (isDashboard && !isLoggedIn) {
        return NextResponse.redirect(new URL("/login", req.url));
    }

    if (isAdmin) {
        if (!isLoggedIn) {
            return NextResponse.redirect(new URL("/login", req.url));
        }
        const role = (req.auth as { user?: { role?: string } })?.user?.role;
        if (role !== "admin") {
            return NextResponse.redirect(new URL("/dashboard", req.url));
        }
    }

    return NextResponse.next();
});

export const config = {
    matcher: ["/((?!_next/static|_next/image|api|favicon.ico|sw\\.js|icons/).*)"],
};
