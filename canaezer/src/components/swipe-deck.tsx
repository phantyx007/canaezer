/* eslint-disable @next/next/no-img-element */
"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { X, MessageCircle, Plus, MapPin, Undo2 } from "lucide-react";
import FavoriteStar from "@/components/favorite-star";
import { createClient } from "@/lib/supabase/client";

export type DeckCard = {
    id: string;
    first_name: string;
    age_years: number;
    country: string;
    region: string;
    profession: string;
    blur_photos: boolean;
    url?: string;
};

const RESULTS: Record<string, string> = {
    ok: "Demande envoyée ✅",
    quota: "Tu as atteint tes 5 demandes du jour.",
    no_photo: "Il te faut une photo validée pour envoyer une demande.",
    exists: "Une demande existe déjà.",
    connected: "Vous êtes déjà en contact.",
    incoming: "Cette personne t'a déjà écrit : regarde dans Demandes.",
};

const THRESHOLD = 90;

export default function SwipeDeck({ cards }: { cards: DeckCard[] }) {
    const [index, setIndex] = useState(0);
    const [dx, setDx] = useState(0);
    const [leaving, setLeaving] = useState(false);
    const [info, setInfo] = useState("");
    const [sending, setSending] = useState(false);
    const startX = useRef<number | null>(null);
    const moved = useRef(false);

    const n = cards.length;
    const c = cards[index];
    if (!c) return null;

    const wrap = (i: number) => (i + n) % n;

    function pass(direction: number) {
        setLeaving(true);
        setDx(direction * 600);
        setTimeout(() => {
            setIndex((i) => (i + 1) % n);
            setDx(0);
            setLeaving(false);
            setInfo("");
        }, 220);
    }

    function down(e: React.PointerEvent) {
        if (leaving) return;
        startX.current = e.clientX;
        moved.current = false;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }

    function move(e: React.PointerEvent) {
        if (startX.current === null) return;
        const d = e.clientX - startX.current;
        if (Math.abs(d) > 6) moved.current = true;
        setDx(d);
    }

    function up() {
        if (startX.current === null) return;
        startX.current = null;
        if (Math.abs(dx) > THRESHOLD) pass(dx > 0 ? 1 : -1);
        else setDx(0);
    }

    async function add() {
        setSending(true);
        const { data, error } = await createClient().rpc("send_contact_request", { p_target: c.id });
        setInfo(error ? "Envoi impossible, réessaie." : RESULTS[data as string] ?? "Envoi impossible.");
        setSending(false);
    }

    return (
        <div className="mx-auto mt-6 max-w-sm">
            <p className="mb-2 text-center text-xs font-medium text-gray-500">
                {index + 1} / {n} · glisse la carte pour passer
            </p>

            <div className="relative">
                {/* Pile de cartes derrière */}
                {n > 2 && <div className="absolute inset-x-6 -bottom-3 top-3 rounded-3xl bg-gray-200" />}
                {n > 1 && <div className="absolute inset-x-3 -bottom-1.5 top-1.5 rounded-3xl bg-gray-100 ring-1 ring-gray-200" />}

                <div
                    onPointerDown={down}
                    onPointerMove={move}
                    onPointerUp={up}
                    onPointerCancel={up}
                    style={{
                        transform: `translateX(${dx}px) rotate(${dx / 25}deg)`,
                        transition: startX.current === null ? "transform 0.22s ease" : "none",
                        opacity: leaving ? 0 : 1,
                        touchAction: "pan-y",
                    }}
                    className="relative overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-gray-200"
                >
                    <Link
                        href={`/decouvrir/${c.id}`}
                        draggable={false}
                        onClickCapture={(e) => { if (moved.current) e.preventDefault(); }}
                        className="relative block aspect-[4/5] overflow-hidden bg-emerald-100"
                    >
                        {c.url && (
                            <img
                                src={c.url}
                                alt={`Photo de ${c.first_name}`}
                                draggable={false}
                                className={`h-full w-full select-none object-cover ${c.blur_photos ? "scale-110 blur-xl" : ""}`}
                            />
                        )}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-20 text-white">
                            <p className="text-2xl font-bold">{c.first_name}, <span className="font-normal">{c.age_years}</span></p>
                            <p className="mt-1 flex items-center gap-1 text-sm"><MapPin size={15} /> {c.region}, {c.country}</p>
                            {c.profession && <p className="mt-2 w-fit rounded-full bg-black/60 px-3 py-1 text-xs">{c.profession}</p>}
                        </div>
                    </Link>
                    <FavoriteStar key={c.id} targetId={c.id} />

                    <div className="flex items-center justify-center gap-3 p-4">
                        <button
                            onClick={() => setIndex(wrap(index - 1))}
                            disabled={n < 2}
                            aria-label="Profil précédent"
                            className="rounded-full bg-gray-100 p-3 text-gray-600 disabled:opacity-30"
                        >
                            <Undo2 size={20} />
                        </button>
                        <button onClick={() => pass(-1)} disabled={n < 2} aria-label="Passer" className="rounded-full bg-red-50 p-3 text-red-500 disabled:opacity-30">
                            <X size={24} />
                        </button>
                        <Link href={`/decouvrir/${c.id}`} aria-label="Écrire un message" className="rounded-full bg-amber-400 p-3 text-white">
                            <MessageCircle size={24} />
                        </Link>
                        <button onClick={add} disabled={sending} className="flex items-center gap-1 rounded-full bg-emerald-600 px-5 py-3 font-semibold text-white disabled:opacity-50">
                            <Plus size={20} /> Ajouter
                        </button>
                    </div>
                </div>
            </div>

            {info && <p className="mt-5 text-center text-sm font-medium text-emerald-800">{info}</p>}
        </div>
    );
}