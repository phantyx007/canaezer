import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function MerciPage({
    searchParams,
}: {
    searchParams: Promise<{ ref?: string }>;
}) {
    const { ref } = await searchParams;
    const supabase = await createClient();
    const { data: status } = ref
        ? await supabase.rpc("payment_status", { p_reference: ref })
        : { data: null };

    const paid = status === "paid";

    return (
        <main className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
            {paid ? (
                <>
                    <div className="text-5xl">🎉</div>
                    <h1 className="mt-3 text-2xl font-bold text-emerald-800">Paiement confirmé !</h1>
                    <p className="mt-2 text-gray-600">Ton compte Premium est maintenant actif.</p>
                    <Link href="/tableau-de-bord" className="mt-6 rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white">
                        Aller à mon tableau de bord
                    </Link>
                </>
            ) : (
                <>
                    <div className="text-5xl">⏳</div>
                    <h1 className="mt-3 text-2xl font-bold">Vérification du paiement…</h1>
                    <p className="mt-2 text-gray-600">
                        Cela prend parfois quelques secondes après la confirmation sur ton téléphone.
                    </p>
                    <Link href={`/premium/merci?ref=${ref ?? ""}`} className="mt-6 rounded-xl bg-gray-900 px-6 py-3 font-semibold text-white">
                        Vérifier à nouveau
                    </Link>
                    <Link href="/premium" className="mt-4 text-sm font-semibold text-emerald-700">
                        ← Retour aux offres
                    </Link>
                </>
            )}
        </main>
    );
}