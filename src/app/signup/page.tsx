"use client";

import { useState, useEffect, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, LayoutDashboard, Users } from "lucide-react";
import { toast } from "sonner";

export default function SignupPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center p-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        }>
            <SignupForm />
        </Suspense>
    );
}

function SignupForm() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [inviteInfo, setInviteInfo] = useState<{ projectName: string; email: string; role: string } | null>(null);
    const router = useRouter();
    const searchParams = useSearchParams();
    const inviteToken = searchParams.get("invite");
    const inviteEmail = searchParams.get("email");

    // Pre-fill email from invite and fetch invite info
    useEffect(() => {
        if (inviteEmail) setEmail(decodeURIComponent(inviteEmail));
        if (inviteToken) {
            fetch(`/api/invites?token=${inviteToken}`)
                .then((r) => r.json())
                .then((data) => {
                    if (!data.error) setInviteInfo(data);
                })
                .catch(() => {});
        }
    }, [inviteToken, inviteEmail]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const res = await fetch("/api/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                toast.error(data.error || "Failed to create account");
                return;
            }

            // Auto sign in after signup
            const result = await signIn("credentials", {
                email,
                password,
                redirect: false,
            });

            if (result?.error) {
                toast.error("Account created but failed to sign in. Please login manually.");
                router.push("/login");
                return;
            }

            // Accept invite if present
            if (inviteToken) {
                try {
                    const inviteRes = await fetch("/api/invites", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ token: inviteToken }),
                    });
                    const inviteData = await inviteRes.json();
                    if (inviteRes.ok && inviteData.projectSlug) {
                        toast.success(`Welcome! You've joined "${inviteData.projectName}"`);
                        router.push(`/dashboard/projects/${inviteData.projectSlug}`);
                        router.refresh();
                        return;
                    }
                } catch {
                    // If invite acceptance fails, still redirect to dashboard
                }
            }

            toast.success("Welcome to TaskFlow!");
            router.push("/dashboard");
            router.refresh();
        } catch {
            toast.error("Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,oklch(0.25_0.1_275),transparent_50%)]" />
            <Card className="w-full max-w-md relative z-10 border-border/50 bg-card/80 backdrop-blur-xl">
                <CardHeader className="text-center space-y-2">
                    <div className="mx-auto w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-2">
                        <LayoutDashboard className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="text-2xl font-bold">Create account</CardTitle>
                    <CardDescription>
                        {inviteInfo
                            ? "Create your account to join the project"
                            : "Get started with TaskFlow for free"}
                    </CardDescription>

                    {/* Invite banner */}
                    {inviteInfo && (
                        <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
                            <div className="flex items-center gap-2 justify-center text-sm">
                                <Users className="h-4 w-4 text-primary" />
                                <span className="text-muted-foreground">
                                    You&apos;re invited to join <strong className="text-foreground">{inviteInfo.projectName}</strong>
                                </span>
                            </div>
                        </div>
                    )}
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Full Name</Label>
                            <Input
                                id="name"
                                type="text"
                                placeholder="John Doe"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                className="bg-background/50"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="bg-background/50"
                                readOnly={!!inviteEmail}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="Min. 6 characters"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={6}
                                className="bg-background/50"
                            />
                        </div>
                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {inviteInfo ? "Create Account & Join Project" : "Create Account"}
                        </Button>
                    </form>
                    <div className="mt-6 text-center text-sm text-muted-foreground">
                        Already have an account?{" "}
                        <Link href="/login" className="text-primary hover:underline font-medium">
                            Sign in
                        </Link>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
