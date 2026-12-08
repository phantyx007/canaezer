import Link from "next/link";
import { Eye, Heart, MessageCircle, TrendingUp, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function ProfileStats() {
    const supabase = await createClient();
    const [{ data }, { data: week }] = await Promise.all([
        supabase.rpc("my_stats"),
        supabase.rpc("my_week_visits"),
    ]);
    const s = Array.isArray(data) ? data[0] : null;
    const days = (week ?? []) as { day: string; total: number }[];
    const max = Math.max(1, ...days.map((d) => d.total));

    const items = [
        { label: "Visiteurs", value: s?.visitors ?? 0, Icon: Eye },
        { label: "Favoris reçus", value: s?.favorites ?? 0, Icon: Heart },
        { label: "Demandes reçues", value: s?.requests ?? 0, Icon: MessageCircle },
    ];

    return (
        <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
                <div className="flex items-center gap-3">
                    <span className="rounded-xl bg-amber-400 p-2.5 text-white"><TrendingUp size={20} /></span>
                    <div>
                        <h2 className="font-semibold">Statistiques de ton profil</h2>
                        <p className="text-xs text-emerald-700">Les 7 derniers jours</p>
                    </div>
                </div>

                <div className="mt-4 grid grid-cols-3 divide-x divide-gray-100 text-center">
                    {items.map(({ label, value, Icon }) => (
                        <div key={label} className="flex flex-col items-center px-1">
                            <span className="rounded-xl bg-emerald-50 p-2 text-emerald-600"><Icon size={18} /></span>
                            <span className="mt-2 text-2xl font-bold">{value}</span>
                            <span className="text-xs text-gray-500">{label}</span>
                        </div>
                    ))}
                </div>

                <p className="mt-5 text-sm text-gray-500">Dernières visites</p>
                <div className="mt-2 flex items-end gap-2">
                    {days.map((d) => (
                        <div key={d.day} className="flex-1 text-center">
                            <div className="flex h-16 items-end">
                                <div
                                    title={`${d.total} visite(s)`}
                                    className={`w-full rounded ${d.total ? "bg-emerald-500" : "bg-gray-200"}`}
                                    style={{ height: `${Math.max((d.total / max) * 100, 8)}%` }}
                                />
                            </div>
                            <span className="text-[11px] text-gray-500">
                                {new Date(d.day).toLocaleDateString("fr-FR", { weekday: "short", timeZone: "UTC" })}
                            </span>
                        </div>
                    ))}
                </div>
            </section>

            <section className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
                <div className="flex items-center gap-3">
                    <span className="rounded-xl bg-amber-100 p-2.5 text-amber-600"><BookOpen size={20} /></span>
                    <div>
                        <h2 className="font-semibold">Académie du mariage</h2>
                        <p className="text-xs text-gray-500">Apprends et prépare-toi</p>
                    </div>
                </div>
                <ul className="mt-4 space-y-3 border-t border-gray-100 pt-4 text-sm text-gray-700">
                    <li>📖 Les critères essentiels du choix</li>
                    <li>🤝 Réussir la période de connaissance</li>
                    <li>🙏 Discerner dans la prière</li>
                </ul>
                <div className="mt-4 flex flex-wrap gap-2 text-xs text-gray-600">
                    {["Préparation", "Communication", "Spiritualité"].map((t) => (
                        <span key={t} className="rounded-full bg-gray-100 px-3 py-1">{t}</span>
                    ))}
                </div>
                <Link href="/academie" className="mt-auto pt-5 text-center text-sm font-semibold text-emerald-700">
                    Explorer l&apos;académie →
                </Link>
            </section>
        </div>
    );
}