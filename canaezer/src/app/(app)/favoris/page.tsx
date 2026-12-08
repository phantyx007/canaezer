import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import ProfileCard, { type CardData } from "@/components/profile-card";

export default async function FavorisPage({
    searchParams,
}: {
    searchParams: Promise<{ onglet?: string }>;
}) {
    const likedMe = (await searchParams).onglet === "qui-m-aime";
    const supabase = await createClient();
    const { data } = await supabase.rpc("my_favorites", { p_box: likedMe ? "liked_me" : "mine" });
    const list = (data ?? []) as CardData[];
    const urls = await signedPhotoUrls(supabase, list.map((c) => c.photo_path));

    const tab = (on: boolean) =>
        `rounded-lg px-4 py-2 text-sm font-semibold ${on ? "bg-emerald-700 text-white" : "bg-white text-gray-600 ring-1 ring-gray-200"}`;

    return (
        <div>
            <h1 className="text-2xl font-bold">Favoris</h1>
            <div className="mt-4 flex gap-2">
                <Link href="/favoris" className={tab(!likedMe)}>Mes favoris</Link>
                <Link href="/favoris?onglet=qui-m-aime" className={tab(likedMe)}>Qui m&apos;aime</Link>
            </div>

            {list.length === 0 ? (
                <div className="mt-6 rounded-2xl bg-white p-10 text-center ring-1 ring-gray-200">
                    <p className="text-gray-600">
                        {likedMe ? "Personne ne t'a encore ajouté en favori." : "Aucun favori pour l'instant."}
                    </p>
                    <Link href="/decouvrir" className="mt-4 inline-block font-semibold text-emerald-700">
                        Découvrir des profils →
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