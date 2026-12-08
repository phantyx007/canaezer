import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import ProfileCard, { type CardData } from "@/components/profile-card";

export default async function VisiteursPage() {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("my_visitors");
    if (error) console.error("Visiteurs :", error.message);

    const list = (data ?? []) as CardData[];
    const urls = await signedPhotoUrls(supabase, list.map((c) => c.photo_path));

    return (
        <div>
            <h1 className="text-2xl font-bold">Mes visiteurs</h1>
            <p className="mt-1 text-sm text-gray-600">
                {list.length} {list.length > 1 ? "personnes ont" : "personne a"} consulté ton profil
            </p>

            {list.length === 0 ? (
                <div className="mt-6 rounded-2xl bg-white p-10 text-center ring-1 ring-gray-200">
                    <p className="text-gray-600">Pas encore de visiteurs. Complète ton profil pour te faire remarquer.</p>
                    <Link href="/mon-profil" className="mt-4 inline-block font-semibold text-emerald-700">
                        Améliorer mon profil →
                    </Link>
                </div>
            ) : (
                <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
                    {list.map((c) => (
                        <ProfileCard key={c.id} c={c} url={c.photo_path ? urls.get(c.photo_path) : undefined} />
                    ))}
                </div>
            )}
        </div>
    );
}