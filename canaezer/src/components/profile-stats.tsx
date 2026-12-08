import { createClient } from "@/lib/supabase/server";

export default async function ProfileStats() {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("my_stats");
    if (error) console.error("Statistiques :", error.message);

    const s = Array.isArray(data) ? data[0] : null;
    const items = [
        { label: "Visiteurs", value: s?.visitors ?? 0, icon: "👁️" },
        { label: "Favoris reçus", value: s?.favorites ?? 0, icon: "⭐" },
        { label: "Demandes reçues", value: s?.requests ?? 0, icon: "💌" },
    ];

    return (
        <section className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-gray-200">
            <h2 className="font-semibold">Statistiques de ton profil</h2>
            <p className="text-xs text-gray-500">Les 7 derniers jours</p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {items.map((i) => (
                    <div key={i.label}>
                        <p className="text-xl">{i.icon}</p>
                        <p className="text-2xl font-bold text-emerald-800">{i.value}</p>
                        <p className="text-xs text-gray-600">{i.label}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}