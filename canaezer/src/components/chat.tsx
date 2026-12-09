"use client";

import {
    useEffect, useMemo, useRef, useState,
    type FormEvent, type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type Msg = {
    id: string;
    sender_id: string;
    body: string;
    created_at: string;
    read_at?: string | null;
};

export const CHAT_PAGE = 40;
const COLS = "id, sender_id, body, created_at, read_at";

function dayLabel(iso: string) {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return "Aujourd'hui";
    if (d.toDateString() === yesterday.toDateString()) return "Hier";
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export default function Chat({
    requestId,
    userId,
    otherName,
    initialMessages,
    initialHasMore,
}: {
    requestId: string;
    userId: string;
    otherName: string;
    initialMessages: Msg[];
    initialHasMore: boolean;
}) {
    const supabase = useMemo(() => createClient(), []);
    const router = useRouter();
    const [messages, setMessages] = useState<Msg[]>(initialMessages);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [text, setText] = useState("");
    const [sending, setSending] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [error, setError] = useState("");
    const listRef = useRef<HTMLDivElement>(null);
    const lastId = messages[messages.length - 1]?.id;
    const lastMine = [...messages].reverse().find((m) => m.sender_id === userId);

    // Défilement vers le dernier message
    useEffect(() => {
        const el = listRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [lastId]);

    // Marque la conversation comme lue à l'ouverture
    useEffect(() => {
        supabase
            .rpc("mark_conversation_read", { p_request: requestId })
            .then(() => router.refresh());
    }, [supabase, requestId, router]);

    // Messages reçus et accusés de lecture en temps réel
    useEffect(() => {
        const channel = supabase
            .channel(`conv-${requestId}`)
            .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "messages", filter: `request_id=eq.${requestId}` },
                (payload) => {
                    const m = payload.new as Msg;
                    setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
                    if (m.sender_id !== userId) {
                        supabase
                            .rpc("mark_conversation_read", { p_request: requestId })
                            .then(() => router.refresh());
                    }
                }
            )
            .on(
                "postgres_changes",
                { event: "UPDATE", schema: "public", table: "messages", filter: `request_id=eq.${requestId}` },
                (payload) => {
                    const m = payload.new as Msg;
                    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, read_at: m.read_at } : x)));
                }
            )
            .subscribe();

        return () => {
            void supabase.removeChannel(channel);
        };
    }, [supabase, requestId, userId, router]);

    async function send() {
        const body = text.trim();
        if (!body || sending) return;
        setSending(true);
        setError("");

        const { data, error: err } = await supabase
            .from("messages")
            .insert({ request_id: requestId, sender_id: userId, body })
            .select(COLS)
            .single();

        setSending(false);
        if (err || !data) {
            setError("Message non envoyé. Réessaie.");
            return;
        }
        setText("");
        const m = data as Msg;
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
    }

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        void send();
    }

    function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void send();
        }
    }

    async function loadOlder() {
        const oldest = messages[0];
        if (!oldest || loadingOlder) return;
        setLoadingOlder(true);

        const { data } = await supabase
            .from("messages")
            .select(COLS)
            .eq("request_id", requestId)
            .lt("created_at", oldest.created_at)
            .order("created_at", { ascending: false })
            .limit(CHAT_PAGE + 1);

        const rows = (data ?? []) as Msg[];
        setHasMore(rows.length > CHAT_PAGE);
        setMessages((prev) => [...rows.slice(0, CHAT_PAGE).reverse(), ...prev]);
        setLoadingOlder(false);
    }

    return (
        <div className="mt-3 flex min-h-0 flex-1 flex-col rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
            <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
                {hasMore && (
                    <div className="text-center">
                        <button
                            type="button"
                            onClick={loadOlder}
                            disabled={loadingOlder}
                            className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
                        >
                            {loadingOlder ? "Chargement..." : "Messages plus anciens"}
                        </button>
                    </div>
                )}

                {messages.length === 0 && (
                    <div className="py-10 text-center text-sm text-gray-500">
                        <div className="text-3xl">👋</div>
                        <p className="mt-2">Commence par saluer {otherName} avec respect et bienveillance.</p>
                    </div>
                )}

                {messages.map((m, i) => {
                    const mine = m.sender_id === userId;
                    const newDay =
                        i === 0 || new Date(m.created_at).toDateString() !== new Date(messages[i - 1].created_at).toDateString();
                    return (
                        <div key={m.id}>
                            {newDay && (
                                <p suppressHydrationWarning className="my-3 text-center text-xs font-medium text-gray-400">
                                    {dayLabel(m.created_at)}
                                </p>
                            )}
                            <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                                <div
                                    className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine
                                        ? "rounded-br-sm bg-emerald-700 text-white"
                                        : "rounded-bl-sm bg-gray-100 text-gray-900"
                                        }`}
                                >
                                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                                    <p
                                        suppressHydrationWarning
                                        className={`mt-1 text-right text-[10px] ${mine ? "text-emerald-100" : "text-gray-500"}`}
                                    >
                                        {new Date(m.created_at).toLocaleTimeString("fr-FR", {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </p>
                                </div>
                            </div>
                            {mine && m.id === lastMine?.id && m.read_at && (
                                <p className="mt-0.5 text-right text-[10px] text-emerald-700">✓ Vu</p>
                            )}
                        </div>
                    );
                })}
            </div>

            <form onSubmit={onSubmit} className="shrink-0 border-t border-gray-200 p-3">
                {error && <p className="mb-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">{error}</p>}
                <div className="flex items-end gap-2">
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={onKeyDown}
                        maxLength={2000}
                        rows={2}
                        placeholder="Écris ton message..."
                        className="flex-1 resize-none rounded-xl border border-gray-300 bg-white p-2 text-sm text-gray-900 focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                        type="submit"
                        disabled={sending || text.trim() === ""}
                        className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                        Envoyer
                    </button>
                </div>
                <p className="mt-2 text-[11px] leading-snug text-gray-500">
                    🛡️ Reste vigilant(e) : n&apos;envoie jamais d&apos;argent ni de données bancaires à quelqu&apos;un que tu
                    n&apos;as pas rencontré, quelle que soit son histoire.
                </p>
            </form>
        </div>
    );
}