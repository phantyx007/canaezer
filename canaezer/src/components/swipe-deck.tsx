/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import Link from "next/link";
import { X, MessageCircle, Plus, MapPin } from "lucide-react";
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

export default function SwipeDeck({ cards }: { cards: DeckCard[] }) {
    const [index, setIndex] = useState(0);
    const [info, setInfo] = useState("");
    const [sending, setSending] = useState(false);
    const c = cards[index];

    if (!c) return <p className="mt-8 text-center text-gray-600">Tu as vu tous les profils de cette série.</p>;

    function next() {
        setInfo("");
        setIndex(index + 1);
    }

    async function add() {
        setSending(true);
        const { data, error } = await createClient().rpc("send_contact_request", { p_target: c.id });
        setInfo(error ? "Envoi impossible, réessaie." : RESULTS[data as string] ?? "Envoi impossible.");
        setSending(false);
    }

    return (
        <div className="mx-auto mt-6 max-w-sm">
            <div className="relative overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-gray-200">
                <Link href={`/decouvrir/${c.id}`} className="relative block aspect-[4/5] overflow-hidden bg-emerald-100">
                    {c.url && (
                        <img src={c.url} alt={`Photo de ${c.first_name}`} className={`h-full w-full object-cover ${c.blur_photos ? "scale-110 blur-xl" : ""}`} />
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-20 text-white">
                        <p className="text-2xl font-bold">{c.first_name}, <span className="font-normal">{c.age_years}</span></p>
                        <p className="mt-1 flex items-center gap-1 text-sm"><MapPin size={15} /> {c.region}, {c.country}</p>
                        {c.profession && <p className="mt-2 w-fit rounded-full bg-black/60 px-3 py-1 text-xs">{c.profession}</p>}
                    </div>
                </Link>
                <FavoriteStar key={c.id} targetId={c.id} />

                <div className="flex items-center justify-center gap-4 p-4">
                    <button onClick={next} aria-label="Passer" className="rounded-full bg-red-50 p-3 text-red-500"><X size={24} /></button>
                    <Link href={`/decouvrir/${c.id}`} aria-label="Écrire un message" className="rounded-full bg-amber-400 p-3 text-white"><MessageCircle size={24} /></Link>
                    <button onClick={add} disabled={sending} className="flex items-center gap-1 rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white disabled:opacity-50">
                        <Plus size={20} /> Ajouter
                    </button>
                </div>
            </div>
            {info && <p className="mt-3 text-center text-sm font-medium text-emerald-800">{info}</p>}
        </div>
    );
}