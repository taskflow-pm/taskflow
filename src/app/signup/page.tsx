"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, LayoutDashboard, Users, ArrowLeft, Mail } from "lucide-react";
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

    // OTP state
    const [step, setStep] = useState<"form" | "otp">("form");
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);
    const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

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

    // Resend cooldown timer
    useEffect(() => {
        if (resendCooldown <= 0) return;
        const t = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
        return () => clearTimeout(t);
    }, [resendCooldown]);

    const handleSendOtp = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!name.trim() || !email.trim() || !password || password.length < 6) {
            toast.error("Please fill in all fields (password min 6 chars)");
            return;
        }

        setSendingOtp(true);
        try {
            const res = await fetch("/api/auth/send-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim() }),
            });
            const data = await res.json();
            if (!res.ok) {
                toast.error(data.error || "Failed to send code");
                return;
            }
            toast.success("Verification code sent to your email!");
            setStep("otp");
            setResendCooldown(60);
            // Focus first OTP input
            setTimeout(() => otpRefs.current[0]?.focus(), 100);
        } catch {
            toast.error("Something went wrong");
        } finally {
            setSendingOtp(false);
        }
    };

    const handleOtpChange = (index: number, value: string) => {
        if (value.length > 1) {
            // Handle paste
            const digits = value.replace(/\D/g, "").slice(0, 6).split("");
            const newOtp = [...otp];
            digits.forEach((d, i) => {
                if (index + i < 6) newOtp[index + i] = d;
            });
            setOtp(newOtp);
            const nextIndex = Math.min(index + digits.length, 5);
            otpRefs.current[nextIndex]?.focus();
            // Auto-submit if all filled
            if (newOtp.every(d => d !== "")) {
                handleSubmitWithOtp(newOtp.join(""));
            }
            return;
        }
        const newOtp = [...otp];
        newOtp[index] = value.replace(/\D/g, "");
        setOtp(newOtp);
        if (value && index < 5) {
            otpRefs.current[index + 1]?.focus();
        }
        // Auto-submit if all filled
        if (newOtp.every(d => d !== "")) {
            handleSubmitWithOtp(newOtp.join(""));
        }
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            otpRefs.current[index - 1]?.focus();
        }
    };

    const handleSubmitWithOtp = async (otpCode?: string) => {
        const code = otpCode || otp.join("");
        if (code.length !== 6) {
            toast.error("Please enter the 6-digit code");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch("/api/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email: email.trim(), password, otp: code }),
            });

            const data = await res.json();

            if (!res.ok) {
                toast.error(data.error || "Failed to create account");
                if (data.error?.includes("expired")) {
                    setOtp(["", "", "", "", "", ""]);
                }
                return;
            }

            // Auto sign in after signup
            const result = await signIn("credentials", {
                email: email.trim(),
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
                        {step === "otp" ? <Mail className="h-6 w-6 text-primary" /> : <LayoutDashboard className="h-6 w-6 text-primary" />}
                    </div>
                    <CardTitle className="text-2xl font-bold">
                        {step === "otp" ? "Check your email" : "Create account"}
                    </CardTitle>
                    <CardDescription>
                        {step === "otp"
                            ? `We sent a 6-digit code to ${email}`
                            : inviteInfo
                                ? "Create your account to join the project"
                                : "Get started with TaskFlow for free"
                        }
                    </CardDescription>

                    {/* Invite banner */}
                    {inviteInfo && step === "form" && (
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
                    {step === "form" ? (
                        <>
                            <form onSubmit={handleSendOtp} className="space-y-4">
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
                                <Button type="submit" className="w-full" disabled={sendingOtp}>
                                    {sendingOtp && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {inviteInfo ? "Continue & Verify Email" : "Continue"}
                                </Button>
                            </form>
                            <div className="mt-6 text-center text-sm text-muted-foreground">
                                Already have an account?{" "}
                                <Link href="/login" className="text-primary hover:underline font-medium">
                                    Sign in
                                </Link>
                            </div>
                        </>
                    ) : (
                        <div className="space-y-6">
                            {/* OTP Input */}
                            <div className="flex justify-center gap-2">
                                {otp.map((digit, i) => (
                                    <Input
                                        key={i}
                                        ref={(el) => { otpRefs.current[i] = el; }}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={6}
                                        value={digit}
                                        onChange={(e) => handleOtpChange(i, e.target.value)}
                                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                                        className="w-11 h-12 text-center text-lg font-bold bg-background/50"
                                    />
                                ))}
                            </div>

                            {/* Verify Button */}
                            <Button
                                className="w-full"
                                disabled={loading || otp.join("").length !== 6}
                                onClick={() => handleSubmitWithOtp()}
                            >
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Verify & Create Account
                            </Button>

                            {/* Resend / Back */}
                            <div className="flex items-center justify-between text-sm">
                                <button
                                    type="button"
                                    onClick={() => { setStep("form"); setOtp(["", "", "", "", "", ""]); }}
                                    className="text-muted-foreground hover:text-foreground flex items-center gap-1"
                                >
                                    <ArrowLeft className="h-3 w-3" /> Back
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSendOtp()}
                                    disabled={resendCooldown > 0 || sendingOtp}
                                    className={`${resendCooldown > 0 ? "text-muted-foreground/50 cursor-not-allowed" : "text-primary hover:underline"}`}
                                >
                                    {sendingOtp ? "Sending..." : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
                                </button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
