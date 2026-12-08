import { createClient } from "@/lib/supabase/server";

type Plan = { code: string; label: string; days: number; price: number };

const fcfa = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;

export default async function PremiumPage() {
    const supabase = await createClient();
    await supabase.rpc("refresh_premium");
    const { data, error } = await supabase.from("plans").select("*").order("days");
    if (error) console.error("Premium :", error.message);
    const plans = (data ?? []) as Plan[];

    return (
        <div className="mx-auto max-w-lg">
            <h1 className="text-center text-2xl font-bold">Passe Premium 👑</h1>
            <p className="mt-1 text-center text-sm text-gray-600">
                Demandes illimitées et badge Premium sur ton profil
            </p>

            <div className="mt-6 space-y-3">
                {plans.map((p) => (
                    <div
                        key={p.code}
                        className={`flex items-center justify-between rounded-2xl border-2 p-4 ${p.code === "1m" ? "border-amber-400 bg-amber-50" : "border-gray-200 bg-white"}`}
                    >
                        <div>
                            <p className="font-bold">
                                Premium {p.label}
                                {p.code === "1m" && (
                                    <span className="ml-2 rounded bg-amber-400 px-1.5 text-xs text-amber-950">POPULAIRE</span>
                                )}
                            </p>
                            <p className="text-sm text-gray-600">
                                soit {fcfa(Math.round((p.price / p.days) * 30))} par mois
                            </p>
                        </div>
                        <p className="text-lg font-bold">{fcfa(p.price)}</p>
                    </div>
                ))}
            </div>

            <button disabled className="mt-6 w-full rounded-xl bg-gray-300 py-3 font-semibold text-gray-600">
                Paiement bientôt disponible
            </button>
        </div>
    );
}