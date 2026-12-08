"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Avatar from "@/components/avatar";

export type ConvItem = {
    request_id: string;
    first_name: string;
    age_years: number;
    verified: boolean;
    url: string | null;
    last_body: string | null;
    last_at: string | null;
    last_from_me: boolean | null;
    unread_count: number;
};

function shortTime(iso: string | null) {
    if (!iso) return "";
    const d = new Date(iso);
    const now = new Date();
    return d.toDateString() === now.toDateString()
        ? d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
        : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export default function MessagesShell({
    convs,
    children,
}: {
    convs: ConvItem[];
    children: ReactNode;
}) {
    const pathname = usePathname();
    const router = useRouter();
    const supabase = useMemo(() => createClient(), []);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const inChat = pathname !== "/messages";
    const activeId = pathname.split("/")[2];

    // Tout nouveau message met la liste à jour (aperçu, pastilles, ordre)
    useEffect(() => {
        const channel = supabase
            .channel("messages-list")
            .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "messages" },
                () => {
                    if (timer.current) clearTimeout(timer.current);
                    timer.current = setTimeout(() => router.refresh(), 400);
                }
            )
            .subscribe();

        return () => {
            if (timer.current) clearTimeout(timer.current);
            void supabase.removeChannel(channel);
        };
    }, [supabase, router]);

    return (
        <div className="grid gap-4 md:grid-cols-[340px_1fr]">
            <aside className={inChat ? "hidden md:block" : "block"}>
                <div className="flex h-[calc(100dvh-11rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 md:h-[calc(100dvh-8rem)]">
                    <div className="shrink-0 border-b border-gray-200 p-4">
                        <h1 className="text-xl font-bold">Messages 💬</h1>
                    </div>

                    {convs.length === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                            <div className="text-4xl">💬</div>
                            <p className="mt-3 font-semibold">Pas encore de conversation</p>
                            <p className="mt-1 text-sm text-gray-600">
                                Dès qu&apos;une demande est acceptée, la discussion s&apos;ouvre ici.
                            </p>
                            <Link
                                href="/decouvrir"
                                className="mt-4 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                            >
                                Découvrir des profils
                            </Link>
                        </div>
                    ) : (
                        <ul className="flex-1 divide-y divide-gray-100 overflow-y-auto">
                            {convs.map((c) => {
                                const preview = c.last_body
                                    ? `${c.last_from_me ? "Toi : " : ""}${c.last_body}`
                                    : "Dis bonjour 👋";
                                const active = c.request_id === activeId;

                                return (
                                    <li key={c.request_id}>
                                        <Link
                                            href={`/messages/${c.request_id}`}
                                            className={`flex items-center gap-3 px-4 py-3 transition ${active ? "bg-emerald-50" : "hover:bg-gray-50"
                                                }`}
                                        >
                                            <Avatar url={c.url} name={c.first_name} className="h-12 w-12" />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-baseline justify-between gap-2">
                                                    <p className="truncate font-semibold">
                                                        {c.first_name}
                                                        {c.verified && <span className="ml-1 text-emerald-600">✓</span>}
                                                    </p>
                                                    <span
                                                        suppressHydrationWarning
                                                        className={`shrink-0 text-xs ${c.unread_count > 0 ? "font-semibold text-emerald-700" : "text-gray-400"
                                                            }`}
                                                    >
                                                        {shortTime(c.last_at)}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <p
                                                        className={`truncate text-sm ${c.unread_count > 0 ? "font-semibold text-gray-900" : "text-gray-600"
                                                            }`}
                                                    >
                                                        {preview}
                                                    </p>
                                                    {c.unread_count > 0 && (
                                                        <span className="shrink-0 rounded-full bg-emerald-600 px-1.5 text-center text-xs font-bold leading-5 text-white">
                                                            {c.unread_count > 9 ? "9+" : c.unread_count}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </aside>

            <section className={inChat ? "block" : "hidden md:block"}>{children}</section>
        </div>
    );
}