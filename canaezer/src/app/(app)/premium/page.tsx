import { createClient } from "@/lib/supabase/server";
import { startPayment } from "@/app/actions/payment";

type Plan = { code: string; label: string; days: number; price: number };
const fcfa = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;

export default async function PremiumPage({
    searchParams,
}: {
    searchParams: Promise<{ erreur?: string }>;
}) {
    const { erreur } = await searchParams;
    const supabase = await createClient();
    await supabase.rpc("refresh_premium");
    const { data } = await supabase.from("plans").select("*").order("days");
    const plans = (data ?? []) as Plan[];

    return (
        <div className="mx-auto max-w-lg">
            <h1 className="text-center text-2xl font-bold">Passe Premium 👑</h1>
            <p className="mt-1 text-center text-sm text-gray-600">
                Demandes illimitées, liste des visiteurs et badge Premium sur ton profil
            </p>

            {erreur && (
                <p className="mt-4 rounded-xl bg-red-50 p-3 text-center text-sm text-red-700">
                    Le paiement n&apos;a pas pu démarrer. Réessaie dans un instant.
                </p>
            )}

            <div className="mt-6 space-y-3">
                {plans.map((p) => (
                    <form key={p.code} action={startPayment}>
                        <input type="hidden" name="plan" value={p.code} />
                        <button
                            type="submit"
                            className={`flex w-full items-center justify-between rounded-2xl border-2 p-4 text-left ${p.code === "1m" ? "border-amber-400 bg-amber-50" : "border-gray-200 bg-white"}`}
                        >
                            <span>
                                <span className="block font-bold">
                                    Premium {p.label}
                                    {p.code === "1m" && (
                                        <span className="ml-2 rounded bg-amber-400 px-1.5 text-xs text-amber-950">POPULAIRE</span>
                                    )}
                                </span>
                                <span className="block text-sm text-gray-600">
                                    soit {fcfa(Math.round((p.price / p.days) * 30))} par mois
                                </span>
                            </span>
                            <span className="text-lg font-bold">{fcfa(p.price)}</span>
                        </button>
                    </form>
                ))}
            </div>

            <p className="mt-4 text-center text-xs text-gray-500">
                Paiement sécurisé par Mobile Money ou carte, via SasPay.
            </p>
        </div>
    );
}