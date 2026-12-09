import Link from "next/link";
import { Rocket } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { startBoost } from "@/app/actions/boost";

const MESSAGES: Record<string, { ok: boolean; text: string }> = {
    ok: { ok: true, text: "Boost lancé ! Ton profil passe en tête de Découvrir pendant 1 heure 🚀" },
    no_photo: { ok: false, text: "Ajoute une photo validée pour pouvoir booster ton profil." },
    active: { ok: false, text: "Un boost est déjà en cours." },
    no_credit: { ok: false, text: "Tu n'as plus de boost. Passe Premium pour en recevoir." },
    error: { ok: false, text: "Une erreur est survenue. Réessaie dans un instant." },
};

export default async function BoostPage({
    searchParams,
}: {
    searchParams: Promise<{ r?: string }>;
}) {
    const result = MESSAGES[(await searchParams).r ?? ""];
    const supabase = await createClient();
    const { data } = await supabase.rpc("my_boost_status");
    const s = Array.isArray(data) ? data[0] : null;

    const credits: number = s?.credits ?? 0;
    const until = s?.active_until ? new Date(s.active_until) : null;
    const minutesLeft = until ? Math.max(Math.ceil((until.getTime() - Date.now()) / 60000), 0) : 0;
    const active = minutesLeft > 0;

    return (
        <div className="mx-auto max-w-lg text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Rocket size={32} />
            </span>
            <h1 className="mt-4 text-2xl font-bold">Booster mon profil</h1>
            <p className="mt-1 text-sm text-gray-600">
                Pendant 1 heure, ton profil passe en tête de la première page de Découvrir.
            </p>

            {result && (
                <p className={`mt-4 rounded-xl p-3 text-sm ${result.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
                    {result.text}
                </p>
            )}

            <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                <p className="text-sm text-gray-600">Boosts restants</p>
                <p className="text-4xl font-bold text-emerald-700">{credits}</p>

                {active ? (
                    <p className="mt-4 font-semibold text-emerald-700">
                        🚀 Boost en cours : encore {minutesLeft} min
                    </p>
                ) : (
                    <form action={startBoost} className="mt-4">
                        <button
                            disabled={credits <= 0}
                            className="w-full rounded-xl bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                            Lancer un boost
                        </button>
                    </form>
                )}
            </div>

            <p className="mt-4 text-sm text-gray-600">
                Les membres <Link href="/premium" className="font-semibold text-amber-700">👑 Premium</Link> reçoivent
                des boosts avec chaque offre. Un boost est offert à l&apos;inscription.
            </p>
        </div>
    );
}