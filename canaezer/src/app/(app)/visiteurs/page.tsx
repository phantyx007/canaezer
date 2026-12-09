import Link from "next/link";
import { Crown, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import ProfileCard, { type CardData } from "@/components/profile-card";

export default async function VisiteursPage() {
    const supabase = await createClient();
    const [{ data }, { data: count }, { data: premium }] = await Promise.all([
        supabase.rpc("my_visitors"),
        supabase.rpc("my_visitor_count"),
        supabase.rpc("quota_status"),
    ]);

    const total = (count as number | null) ?? 0;
    const isPremium = (Array.isArray(premium) ? premium[0] : null)?.daily_limit === -1;
    const list = (data ?? []) as CardData[];
    const urls = await signedPhotoUrls(supabase, list.map((c) => c.photo_path));

    return (
        <div>
            <h1 className="text-2xl font-bold">Mes visiteurs</h1>
            <p className="mt-1 text-sm text-gray-600">
                {total} {total > 1 ? "personnes ont" : "personne a"} consulté ton profil
            </p>

            {!isPremium && (
                <div className="mt-6 rounded-2xl bg-gradient-to-br from-amber-50 to-white p-8 text-center ring-1 ring-amber-200">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                        <Lock size={26} />
                    </span>
                    <p className="mt-4 text-lg font-bold">
                        {total > 0
                            ? `${total} ${total > 1 ? "personnes ont" : "personne a"} vu ton profil`
                            : "Découvre qui visite ton profil"}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                        La liste des visiteurs est réservée aux membres Premium.
                    </p>
                    <Link
                        href="/premium"
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 font-semibold text-amber-950 hover:bg-amber-500"
                    >
                        <Crown size={18} /> Voir les offres Premium
                    </Link>
                </div>
            )}

            {isPremium && total === 0 && (
                <div className="mt-6 rounded-2xl bg-white p-10 text-center ring-1 ring-gray-200">
                    <p className="text-gray-600">Pas encore de visiteurs. Complète ton profil pour te faire remarquer.</p>
                    <Link href="/mon-profil" className="mt-4 inline-block font-semibold text-emerald-700">
                        Améliorer mon profil →
                    </Link>
                </div>
            )}

            {isPremium && list.length > 0 && (
                <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
                    {list.map((c) => (
                        <ProfileCard key={c.id} c={c} url={c.photo_path ? urls.get(c.photo_path) : undefined} />
                    ))}
                </div>
            )}
        </div>
    );
}