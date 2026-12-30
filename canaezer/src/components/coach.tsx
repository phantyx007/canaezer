"use client";

import { useState, useRef, useEffect, useTransition, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { askCoach } from "@/app/actions/coach";

type Msg = { from: "me" | "coach"; text: string };

export default function Coach() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [pending, startTransition] = useTransition();
    const [messages, setMessages] = useState<Msg[]>([
        { from: "coach", text: "Salam 🙏 Pose-moi ta question, par exemple sur ton profil, la sécurité ou le mariage." },
    ]);
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ block: "nearest" });
    }, [messages, open, pending]);

    if (pathname.startsWith("/messages")) return null;

    function ask(text: string) {
        const question = text.trim();
        if (!question || pending) return;
        setMessages((m) => [...m, { from: "me", text: question }]);
        setInput("");

        startTransition(async () => {
            try {
                const { answer } = await askCoach(question);
                setMessages((m) => [...m, { from: "coach", text: answer }]);
            } catch {
                setMessages((m) => [...m, { from: "coach", text: "Je n'ai pas pu répondre, réessaie dans un instant." }]);
            }
        });
    }

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        ask(input);
    }

    return (
        <div className="fixed bottom-20 right-4 z-30 flex flex-col items-end lg:bottom-4">
            {open && (
                <div className="mb-2 flex h-96 w-80 max-w-[90vw] flex-col rounded-2xl bg-white shadow-xl ring-1 ring-gray-200">
                    <div className="flex items-center justify-between rounded-t-2xl bg-emerald-700 px-4 py-3 text-white">
                        <span className="flex items-center gap-2 font-semibold">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/coach-homme.png" alt="" className="h-7 w-7 rounded-full" />
                            Coach
                        </span>
                        <button onClick={() => setOpen(false)} aria-label="Fermer" className="text-lg">✕</button>
                    </div>

                    <div className="flex-1 space-y-2 overflow-y-auto p-3">
                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
                                <p
                                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.from === "me"
                                        ? "rounded-br-sm bg-emerald-700 text-white"
                                        : "rounded-bl-sm bg-gray-100 text-gray-900"
                                        }`}
                                >
                                    {m.text}
                                </p>
                            </div>
                        ))}
                        {pending && (
                            <div className="flex justify-start">
                                <p className="rounded-2xl rounded-bl-sm bg-gray-100 px-3 py-2 text-sm text-gray-500">
                                    Le Coach réfléchit…
                                </p>
                            </div>
                        )}
                        <div ref={endRef} />
                    </div>

                    {messages.length <= 1 && (
                        <div className="flex flex-wrap gap-1.5 px-3 pb-2">
                            {["Comment rester en sécurité ?", "Comment savoir si c'est la bonne personne ?", "Comment faire le premier pas ?"].map((q) => (
                                <button
                                    key={q}
                                    onClick={() => ask(q)}
                                    disabled={pending}
                                    className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 disabled:opacity-50"
                                >
                                    {q}
                                </button>
                            ))}
                        </div>
                    )}

                    <form onSubmit={onSubmit} className="flex gap-2 border-t border-gray-100 p-2">
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Écris ta question..."
                            disabled={pending}
                            className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none disabled:bg-gray-50"
                        />
                        <button
                            type="submit"
                            disabled={pending}
                            className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                            Envoyer
                        </button>
                    </form>
                </div>
            )}

            <button
                onClick={() => setOpen(!open)}
                aria-label="Ouvrir le Coach"
                className="flex items-center gap-2 rounded-full bg-emerald-700 py-2 pl-2 pr-4 font-semibold text-white shadow-lg"
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/coach-homme.png" alt="" className="h-8 w-8 rounded-full" />
                <span className="hidden sm:inline">Coach</span>
            </button>
        </div>
    );
}