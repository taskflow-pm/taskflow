"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, KeyRound, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const res = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });

            if (res.ok) {
                setSuccess(true);
                toast.success("Password reset link sent to your email");
            } else {
                const data = await res.json();
                toast.error(data.error || "Failed to send reset link");
            }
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
                {!success ? (
                    <>
                        <CardHeader className="text-center space-y-2">
                            <div className="mx-auto w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-2">
                                <KeyRound className="h-6 w-6 text-primary" />
                            </div>
                            <CardTitle className="text-2xl font-bold">Forgot password</CardTitle>
                            <CardDescription>
                                Enter your email address to receive a password reset link.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email address</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        className="bg-background/50"
                                    />
                                </div>
                                <Button type="submit" className="w-full" disabled={loading}>
                                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Send reset link
                                </Button>
                            </form>
                            <div className="mt-6 text-center">
                                <Link href="/login" className="text-sm font-medium text-primary hover:underline inline-flex items-center">
                                    <ArrowLeft className="h-4 w-4 mr-1" />
                                    Back to log in
                                </Link>
                            </div>
                        </CardContent>
                    </>
                ) : (
                    <CardContent className="pt-6">
                        <div className="text-center space-y-2 mb-6">
                            <div className="mx-auto w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-2">
                                <KeyRound className="h-6 w-6 text-primary" />
                            </div>
                        </div>
                        <div className="p-4 bg-primary/10 rounded-lg text-center space-y-3">
                            <p className="font-medium text-primary">Email Sent!</p>
                            <p className="text-sm text-foreground/80">
                                We've sent an email to <strong>{email}</strong> with a link to reset your password.
                            </p>
                        </div>
                        <div className="mt-6 text-center">
                            <Link href="/login" className="text-sm font-medium text-primary hover:underline inline-flex items-center">
                                <ArrowLeft className="h-4 w-4 mr-1" />
                                Back to log in
                            </Link>
                        </div>
                    </CardContent>
                )}
            </Card>
        </div>
    );
}
