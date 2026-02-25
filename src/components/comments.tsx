"use client";

import { useState, useEffect, useCallback, forwardRef, useImperativeHandle, useRef } from "react";
import { useSession } from "next-auth/react";
import { useEditor, EditorContent, Editor, ReactRenderer } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Mention from "@tiptap/extension-mention";
import tippy, { Instance as TippyInstance } from "tippy.js";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

interface Member {
    id: string;
    user: { id: string; name: string; email: string; avatar: string | null };
}

interface Comment {
    id: string;
    content: string;
    mentions: string | null;
    createdAt: string;
    user: { id: string; name: string; email: string; avatar: string | null };
}

// ---- Mention Suggestion List Component ----
interface SuggestionListProps {
    items: { id: string; name: string; email: string }[];
    command: (item: { id: string; label: string }) => void;
}

interface SuggestionListRef {
    onKeyDown: (event: { event: KeyboardEvent }) => boolean;
}

const MentionList = forwardRef<SuggestionListRef, SuggestionListProps>(
    ({ items, command }, ref) => {
        const [selectedIndex, setSelectedIndex] = useState(0);

        useEffect(() => { setSelectedIndex(0); }, [items]);

        useImperativeHandle(ref, () => ({
            onKeyDown: ({ event }: { event: KeyboardEvent }) => {
                if (event.key === "ArrowUp") {
                    setSelectedIndex((prev) => (prev - 1 + items.length) % items.length);
                    return true;
                }
                if (event.key === "ArrowDown") {
                    setSelectedIndex((prev) => (prev + 1) % items.length);
                    return true;
                }
                if (event.key === "Enter") {
                    if (items[selectedIndex]) {
                        command({ id: items[selectedIndex].id, label: items[selectedIndex].name });
                    }
                    return true;
                }
                return false;
            },
        }));

        if (!items.length) {
            return (
                <div className="bg-popover border border-border rounded-lg shadow-xl p-2 text-sm text-muted-foreground">
                    No members found
                </div>
            );
        }

        return (
            <div className="bg-popover border border-border rounded-lg shadow-xl overflow-hidden min-w-[200px]">
                {items.map((item, index) => (
                    <button
                        key={item.id}
                        type="button"
                        className={cn(
                            "w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-accent transition-colors",
                            index === selectedIndex && "bg-accent"
                        )}
                        onClick={() => command({ id: item.id, label: item.name })}
                    >
                        <Avatar className="h-5 w-5">
                            <AvatarFallback className="text-[9px] bg-primary/20 text-primary">
                                {item.name.split(" ").map(n => n[0]).join("")}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <span className="font-medium">{item.name}</span>
                            <span className="text-muted-foreground ml-1.5 text-xs">{item.email}</span>
                        </div>
                    </button>
                ))}
            </div>
        );
    }
);

MentionList.displayName = "MentionList";

// ---- Comment Section ----
interface CommentSectionProps {
    taskId: string;
    members: Member[];
}

export function CommentSection({ taskId, members }: CommentSectionProps) {
    const { data: session } = useSession();
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const memberSuggestions = members.map(m => ({
        id: m.user.id,
        name: m.user.name,
        email: m.user.email,
    }));

    const fetchComments = useCallback(() => {
        fetch(`/api/comments?taskId=${taskId}`)
            .then(r => r.json())
            .then(data => setComments(Array.isArray(data) ? data : []))
            .catch(() => { })
            .finally(() => setLoading(false));
    }, [taskId]);

    useEffect(() => { fetchComments(); }, [fetchComments]);

    // Ref to hold the latest submit function so the editor can call it
    const submitRef = useRef<() => void>(() => {});

    // Comment editor with @mentions
    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                heading: false,
                codeBlock: false,
                horizontalRule: false,
            }),
            Placeholder.configure({ placeholder: "Write a comment... Use @ to mention team members" }),
            Mention.configure({
                HTMLAttributes: {
                    class: "mention",
                },
                suggestion: {
                    items: ({ query }: { query: string }) => {
                        return memberSuggestions.filter(item =>
                            item.name.toLowerCase().includes(query.toLowerCase()) ||
                            item.email.toLowerCase().includes(query.toLowerCase())
                        ).slice(0, 5);
                    },
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    render: () => {
                        let component: ReactRenderer<SuggestionListRef> | null = null;
                        let popup: TippyInstance[] | null = null;

                        return {
                            onStart: (props: any) => {
                                component = new ReactRenderer(MentionList, {
                                    props,
                                    editor: props.editor,
                                });

                                if (!props.clientRect) return;

                                popup = tippy("body", {
                                    getReferenceClientRect: props.clientRect,
                                    appendTo: () => document.body,
                                    content: component.element,
                                    showOnCreate: true,
                                    interactive: true,
                                    trigger: "manual",
                                    placement: "bottom-start",
                                });
                            },
                            onUpdate: (props: any) => {
                                component?.updateProps(props);
                                if (props.clientRect && popup?.[0]) {
                                    popup[0].setProps({
                                        getReferenceClientRect: props.clientRect,
                                    });
                                }
                            },
                            onKeyDown: (props: any) => {
                                if (props.event.key === "Escape") {
                                    popup?.[0]?.hide();
                                    return true;
                                }
                                return component?.ref?.onKeyDown(props) ?? false;
                            },
                            onExit: () => {
                                popup?.[0]?.destroy();
                                component?.destroy();
                            },
                        };
                    },
                },
            }),
        ],
        editorProps: {
            attributes: {
                class: "prose prose-invert prose-sm max-w-none focus:outline-none min-h-[40px] max-h-[120px] overflow-y-auto px-3 py-2 break-words",
            },
            handleKeyDown: (_view, event) => {
                // Enter sends comment, Shift+Enter creates new line
                if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    submitRef.current();
                    return true;
                }
                return false;
            },
        },
    });

    const handleSubmit = useCallback(async () => {
        if (!editor || editor.isEmpty) return;
        setSubmitting(true);

        const content = editor.getHTML();

        // Extract mentioned user IDs from the HTML
        const mentionRegex = /data-id="([^"]+)"/g;
        const mentions: string[] = [];
        let match;
        while ((match = mentionRegex.exec(content)) !== null) {
            mentions.push(match[1]);
        }

        try {
            const res = await fetch("/api/comments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ taskId, content, mentions }),
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || "Failed to post comment");
            }

            editor.commands.clearContent();
            fetchComments();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to post comment");
        } finally {
            setSubmitting(false);
        }
    }, [editor, taskId, fetchComments]);

    // Keep submitRef in sync so the editor's handleKeyDown always calls the latest version
    useEffect(() => {
        submitRef.current = handleSubmit;
    }, [handleSubmit]);

    const handleDelete = async (commentId: string) => {
        try {
            await fetch(`/api/comments?id=${commentId}`, { method: "DELETE" });
            fetchComments();
        } catch {
            toast.error("Failed to delete comment");
        }
    };

    return (
        <div className="space-y-3">
            <h4 className="text-sm font-semibold flex items-center gap-2">
                💬 Comments
                {comments.length > 0 && (
                    <span className="text-xs text-muted-foreground font-normal">({comments.length})</span>
                )}
            </h4>

            {/* Comment list */}
            {loading ? (
                <div className="flex justify-center py-3">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
            ) : comments.length > 0 ? (
                <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                    {comments.map((comment) => (
                        <div key={comment.id} className="flex gap-2.5 group">
                            <Avatar className="h-7 w-7 flex-shrink-0 mt-0.5">
                                <AvatarFallback className="text-[10px] bg-primary/20 text-primary">
                                    {comment.user.name.split(" ").map(n => n[0]).join("")}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold">{comment.user.name}</span>
                                    <span className="text-[10px] text-muted-foreground">
                                        {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                                    </span>
                                    {comment.user.id === session?.user?.id && (
                                        <button
                                            onClick={() => handleDelete(comment.id)}
                                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                                        </button>
                                    )}
                                </div>
                                <div
                                    className="text-sm text-foreground/90 mt-0.5 comment-content"
                                    dangerouslySetInnerHTML={{ __html: comment.content }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-xs text-muted-foreground py-2">No comments yet. Be the first to comment!</p>
            )}

            {/* Comment input */}
            {editor && (
                <div className="rounded-lg border border-border/50 bg-background/30 overflow-hidden">
                    <EditorContent editor={editor} />
                    <div className="flex items-center justify-between px-2 py-1.5 border-t border-border/30">
                        <span className="text-[10px] text-muted-foreground">
                            <kbd className="px-1 py-0.5 rounded bg-muted text-[10px]">@</kbd> mention
                            <span className="mx-1">·</span>
                            <kbd className="px-1 py-0.5 rounded bg-muted text-[10px]">↵</kbd> send
                            <span className="mx-1">·</span>
                            <kbd className="px-1 py-0.5 rounded bg-muted text-[10px]">⇧↵</kbd> new line
                        </span>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2"
                            onClick={handleSubmit}
                            disabled={submitting || !editor || editor.isEmpty}
                        >
                            {submitting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <Send className="h-3.5 w-3.5" />
                            )}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
