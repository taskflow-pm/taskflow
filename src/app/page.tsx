import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
    LayoutDashboard, Users, Bell, ArrowRight, MessageSquare,
    BarChart2, Calendar, Check, GitFork, Shield, Database,
    Terminal, ExternalLink, Boxes, Heart, Clock, Tag,
    Paperclip, CheckSquare, Star, Smartphone, Zap,
} from "lucide-react";

// Update this when you publish the repo
const GITHUB_URL = "https://github.com/taskflow-pm/taskflow";

const FEATURES = [
    {
        icon: LayoutDashboard,
        title: "Kanban Boards",
        desc: "Drag & drop tasks across customizable columns. Switch between board, list, and table views.",
        accent: "from-primary/20 to-purple-500/20",
    },
    {
        icon: Users,
        title: "Team Collaboration",
        desc: "Invite members via email, assign tasks, set roles, and work together in real-time.",
        accent: "from-blue-500/20 to-cyan-500/20",
    },
    {
        icon: MessageSquare,
        title: "Rich Comments",
        desc: "Notion-style rich text editor with @mentions, formatting, and threaded discussions.",
        accent: "from-pink-500/20 to-rose-500/20",
    },
    {
        icon: BarChart2,
        title: "Analytics Dashboard",
        desc: "Track project progress with visual charts. See completion rates and team productivity.",
        accent: "from-green-500/20 to-emerald-500/20",
    },
    {
        icon: Calendar,
        title: "Calendar View",
        desc: "Visualize all deadlines and milestones on a calendar. Never miss a due date again.",
        accent: "from-orange-500/20 to-amber-500/20",
    },
    {
        icon: Bell,
        title: "Smart Notifications",
        desc: "Email, browser push, and webhook notifications for mentions, assignments, and deadlines.",
        accent: "from-violet-500/20 to-indigo-500/20",
    },
];

const EXTRA_FEATURES = [
    "Time Tracking", "File Attachments", "Task Labels", "Checklists",
    "Favorites", "Dark Mode", "PWA Support", "Task Dependencies",
];

const TECH_STACK = [
    "Next.js", "React", "TypeScript", "Prisma", "PostgreSQL",
    "Tailwind CSS", "NextAuth.js", "SWR", "Radix UI",
];

const OPEN_SOURCE_PILLARS = [
    {
        icon: Database,
        title: "Self-Hostable",
        desc: "Deploy on your own infrastructure. Keep full control of your data and privacy.",
    },
    {
        icon: GitFork,
        title: "Community Driven",
        desc: "Built by developers, for developers. Contribute features, report bugs, shape the roadmap.",
    },
    {
        icon: Shield,
        title: "Your Data, Your Rules",
        desc: "No tracking, no telemetry, no data selling. Complete transparency with open source code.",
    },
];

const QUICK_START_STEPS = [
    {
        step: "1",
        title: "Clone the repository",
        code: `git clone ${GITHUB_URL}.git\ncd taskflow\nnpm install`,
    },
    {
        step: "2",
        title: "Configure environment",
        code: "cp .env.example .env\n# Add your database URL, auth secret, and SMTP config",
    },
    {
        step: "3",
        title: "Start developing",
        code: "npx prisma db push\nnpm run dev",
    },
];

export default function HomePage() {
    return (
        <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
            {/* Background Effects */}
            <div className="fixed inset-0 pointer-events-none" aria-hidden>
                <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary/8 rounded-full blur-[128px]" />
                <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-[128px]" />
            </div>

            {/* ── Navbar ── */}
            <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl">
                <div className="max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-6 h-14 sm:h-16">
                    <Link href="/" className="flex items-center gap-2.5">
                        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                            <LayoutDashboard className="h-4 w-4 text-primary-foreground" />
                        </div>
                        <span className="text-lg font-bold tracking-tight">TaskFlow</span>
                    </Link>

                    <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
                        <a href="#features" className="hover:text-foreground transition-colors">Features</a>
                        <a href="#open-source" className="hover:text-foreground transition-colors">Open Source</a>
                        <a href="#quickstart" className="hover:text-foreground transition-colors">Quick Start</a>
                        <a
                            href={GITHUB_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-foreground transition-colors inline-flex items-center gap-1.5"
                        >
                            GitHub <ExternalLink className="h-3 w-3" />
                        </a>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <Button variant="ghost" size="sm" asChild>
                            <Link href="/login">Sign In</Link>
                        </Button>
                        <Button size="sm" asChild>
                            <Link href="/signup">Get Started</Link>
                        </Button>
                    </div>
                </div>
            </nav>

            {/* ── Hero ── */}
            <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28 md:pt-32 pb-12 sm:pb-16">
                <div className="max-w-3xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-sm mb-8">
                        <Boxes className="h-3.5 w-3.5" />
                        Free &amp; Open Source
                    </div>

                    <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1] mb-6">
                        Project Management
                        <br />
                        <span className="bg-gradient-to-r from-primary via-purple-400 to-pink-400 bg-clip-text text-transparent">
                            That Just Works
                        </span>
                    </h1>

                    <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
                        Kanban boards, team collaboration, time tracking, and real-time
                        notifications. Self-hostable, fully open source, and free forever.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
                        <Button size="lg" asChild className="w-full sm:w-auto px-8 h-12 text-base">
                            <Link href="/signup">
                                Get Started Free <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </Button>
                        <Button size="lg" variant="outline" asChild className="w-full sm:w-auto px-8 h-12 text-base">
                            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                                <GitFork className="mr-2 h-4 w-4" />
                                Star on GitHub
                            </a>
                        </Button>
                    </div>
                </div>

                {/* App Preview Mockup */}
                <div className="mt-16 sm:mt-20 relative">
                    <div className="absolute inset-0 bg-gradient-to-t from-primary/10 via-primary/5 to-transparent rounded-2xl blur-2xl -z-10 scale-105" />

                    <div className="rounded-xl border border-border/60 bg-card/80 backdrop-blur-sm overflow-hidden shadow-2xl shadow-primary/5">
                        {/* Window chrome */}
                        <div className="flex items-center gap-2 px-4 py-3 border-b border-border/50 bg-background/50">
                            <div className="flex gap-1.5">
                                <div className="w-3 h-3 rounded-full bg-red-500/60" />
                                <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                                <div className="w-3 h-3 rounded-full bg-green-500/60" />
                            </div>
                            <div className="flex-1 text-center">
                                <span className="text-xs text-muted-foreground/50 hidden sm:inline">
                                    taskflow / dashboard / projects / my-project
                                </span>
                            </div>
                        </div>

                        {/* Kanban Board */}
                        <div className="p-3 sm:p-5 overflow-x-auto">
                            <div className="flex gap-3 sm:gap-4 min-w-[640px]">
                                {/* To Do */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-3">
                                        <div className="w-2 h-2 rounded-full bg-muted-foreground/40" />
                                        <span className="text-sm font-medium text-muted-foreground">To Do</span>
                                        <span className="text-xs text-muted-foreground/40 ml-auto">3</span>
                                    </div>
                                    <div className="space-y-2">
                                        {[
                                            { name: "Design system tokens", badge: "Design", badgeColor: "bg-purple-500/15 text-purple-400" },
                                            { name: "API rate limiting", badge: "High", badgeColor: "bg-red-500/15 text-red-400" },
                                            { name: "User onboarding flow", badge: "Feature", badgeColor: "bg-blue-500/15 text-blue-400" },
                                        ].map((t, i) => (
                                            <div key={i} className="p-3 rounded-lg border border-border/40 bg-background/60">
                                                <p className="text-sm mb-2">{t.name}</p>
                                                <span className={`text-[10px] px-1.5 py-0.5 rounded ${t.badgeColor}`}>{t.badge}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* In Progress */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-3">
                                        <div className="w-2 h-2 rounded-full bg-primary" />
                                        <span className="text-sm font-medium text-muted-foreground">In Progress</span>
                                        <span className="text-xs text-muted-foreground/40 ml-auto">2</span>
                                    </div>
                                    <div className="space-y-2">
                                        {["Implement drag & drop", "Real-time notifications"].map((name, i) => (
                                            <div key={i} className="p-3 rounded-lg border border-primary/20 bg-primary/[0.03]">
                                                <p className="text-sm mb-2">{name}</p>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/15 text-primary">In Progress</span>
                                                    <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center">
                                                        <span className="text-[8px] text-primary font-semibold">M</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Done */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-3">
                                        <div className="w-2 h-2 rounded-full bg-green-500" />
                                        <span className="text-sm font-medium text-muted-foreground">Done</span>
                                        <span className="text-xs text-muted-foreground/40 ml-auto">4</span>
                                    </div>
                                    <div className="space-y-2">
                                        {["Auth system", "Database schema", "Project CRUD", "Team invites"].map((name, i) => (
                                            <div key={i} className="p-3 rounded-lg border border-border/30 bg-background/40 opacity-60">
                                                <p className="text-sm line-through text-muted-foreground mb-2">{name}</p>
                                                <div className="flex items-center gap-1">
                                                    <Check className="h-3 w-3 text-green-500/70" />
                                                    <span className="text-[10px] text-green-500/60">Completed</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Features ── */}
            <section id="features" className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-28">
                <div className="text-center mb-14">
                    <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
                        Everything you need to ship
                    </h2>
                    <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
                        A complete project management toolkit built for developers and teams.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {FEATURES.map((feature, i) => (
                        <div
                            key={i}
                            className="group relative p-6 rounded-xl border border-border/40 bg-card/30 backdrop-blur-sm hover:border-border/60 hover:bg-card/50 transition-all duration-300"
                        >
                            <div className={`absolute inset-0 rounded-xl bg-gradient-to-br ${feature.accent} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
                            <div className="relative">
                                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/15 transition-colors">
                                    <feature.icon className="h-5 w-5 text-primary" />
                                </div>
                                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                                <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Extra features */}
                <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
                    {EXTRA_FEATURES.map((f) => (
                        <span key={f} className="inline-flex items-center gap-1.5">
                            <Check className="h-3.5 w-3.5 text-primary/70" />
                            {f}
                        </span>
                    ))}
                </div>
            </section>

            {/* ── Open Source ── */}
            <section id="open-source" className="relative z-10 py-20 sm:py-28 border-y border-border/30">
                <div className="max-w-6xl mx-auto px-4 sm:px-6">
                    <div className="text-center mb-14">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-green-500/20 bg-green-500/5 text-green-400 text-sm mb-6">
                            <Shield className="h-3.5 w-3.5" />
                            MIT License
                        </div>
                        <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
                            Proudly Open Source
                        </h2>
                        <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
                            TaskFlow is open source and free forever. Self-host it, modify it,
                            and make it yours. No vendor lock-in, no hidden costs.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {OPEN_SOURCE_PILLARS.map((item, i) => (
                            <div key={i} className="text-center p-8 rounded-xl border border-border/40 bg-card/20">
                                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                                    <item.icon className="h-6 w-6 text-primary" />
                                </div>
                                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Tech Stack ── */}
            <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-28">
                <div className="text-center mb-12">
                    <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
                        Built with Modern Tools
                    </h2>
                    <p className="text-muted-foreground">
                        A production-ready stack you already know and love.
                    </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 md:gap-4">
                    {TECH_STACK.map((tech) => (
                        <div
                            key={tech}
                            className="px-5 py-2.5 rounded-lg border border-border/40 bg-card/30 text-sm font-medium text-muted-foreground hover:text-foreground hover:border-border/60 transition-colors"
                        >
                            {tech}
                        </div>
                    ))}
                </div>
            </section>

            {/* ── Quick Start ── */}
            <section id="quickstart" className="relative z-10 py-20 sm:py-28 border-t border-border/30">
                <div className="max-w-3xl mx-auto px-4 sm:px-6">
                    <div className="text-center mb-14">
                        <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
                            Up and Running in Minutes
                        </h2>
                        <p className="text-base sm:text-lg text-muted-foreground">
                            Three commands to your own TaskFlow instance.
                        </p>
                    </div>

                    <div className="space-y-8">
                        {QUICK_START_STEPS.map((item) => (
                            <div key={item.step} className="flex gap-4 sm:gap-6">
                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/15 border border-primary/20 flex items-center justify-center mt-0.5">
                                    <span className="text-sm font-bold text-primary">{item.step}</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-semibold mb-3">{item.title}</h3>
                                    <div className="rounded-lg border border-border/50 bg-background/80 overflow-hidden">
                                        <div className="flex items-center gap-2 px-4 py-2 border-b border-border/30 bg-card/30">
                                            <Terminal className="h-3.5 w-3.5 text-muted-foreground/50" />
                                            <span className="text-xs text-muted-foreground/50">terminal</span>
                                        </div>
                                        <pre className="p-4 text-sm text-muted-foreground overflow-x-auto">
                                            <code>{item.code}</code>
                                        </pre>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── CTA Banner ── */}
            <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
                <div className="relative rounded-2xl border border-border/40 bg-gradient-to-br from-primary/5 via-card/50 to-purple-500/5 p-8 sm:p-12 md:p-16 text-center overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,oklch(0.65_0.2_275/0.08),transparent_70%)]" />
                    <div className="relative">
                        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight mb-4">
                            Ready to take control of your projects?
                        </h2>
                        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto mb-8">
                            Start for free, self-host when you&apos;re ready. No credit card required.
                        </p>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
                            <Button size="lg" asChild className="w-full sm:w-auto px-8 h-12 text-base">
                                <Link href="/signup">
                                    Get Started Free <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                            <Button size="lg" variant="outline" asChild className="w-full sm:w-auto px-8 h-12 text-base">
                                <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                                    View on GitHub <ExternalLink className="ml-2 h-4 w-4" />
                                </a>
                            </Button>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Footer ── */}
            <footer className="relative z-10 border-t border-border/30">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                        {/* Brand */}
                        <div className="col-span-2 md:col-span-1">
                            <div className="flex items-center gap-2 mb-4">
                                <div className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center">
                                    <LayoutDashboard className="h-3.5 w-3.5 text-primary-foreground" />
                                </div>
                                <span className="font-bold">TaskFlow</span>
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                Open source project management for teams that ship.
                            </p>
                        </div>

                        {/* Product */}
                        <div>
                            <h4 className="font-semibold text-sm mb-4">Product</h4>
                            <ul className="space-y-2.5 text-sm text-muted-foreground">
                                <li><a href="#features" className="hover:text-foreground transition-colors">Features</a></li>
                                <li><a href="#quickstart" className="hover:text-foreground transition-colors">Quick Start</a></li>
                                <li><Link href="/login" className="hover:text-foreground transition-colors">Sign In</Link></li>
                                <li><Link href="/signup" className="hover:text-foreground transition-colors">Create Account</Link></li>
                            </ul>
                        </div>

                        {/* Community */}
                        <div>
                            <h4 className="font-semibold text-sm mb-4">Community</h4>
                            <ul className="space-y-2.5 text-sm text-muted-foreground">
                                <li><a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">GitHub</a></li>
                                <li><a href={`${GITHUB_URL}/issues`} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">Report a Bug</a></li>
                                <li><a href={`${GITHUB_URL}/discussions`} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">Discussions</a></li>
                                <li><a href={`${GITHUB_URL}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">Contributing</a></li>
                            </ul>
                        </div>

                        {/* Legal */}
                        <div>
                            <h4 className="font-semibold text-sm mb-4">Legal</h4>
                            <ul className="space-y-2.5 text-sm text-muted-foreground">
                                <li><a href={`${GITHUB_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">MIT License</a></li>
                                <li><a href="#open-source" className="hover:text-foreground transition-colors">Open Source</a></li>
                            </ul>
                        </div>
                    </div>

                    <div className="mt-12 pt-6 border-t border-border/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <p className="text-sm text-muted-foreground">
                            &copy; {new Date().getFullYear()} TaskFlow. Released under the MIT License.
                        </p>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            Built with <Heart className="h-3.5 w-3.5 text-red-400 mx-0.5" /> by the community
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
