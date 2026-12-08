import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import ProfileDetails, { type ProfileData } from "@/components/profile-details";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type FullProfile = ProfileData & {
    id: string;
    verified: boolean;
    is_premium: boolean;
    blur_photos: boolean;
    photo_paths: string[] | null;
};

export default async function ProfilePage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    if (!UUID.test(id)) notFound();

    const supabase = await createClient();
    const { data } = await supabase.rpc("get_profile", { target: id });
    const p = (Array.isArray(data) ? data[0] : null) as FullProfile | null;
    if (!p) notFound();

    const urls = await signedPhotoUrls(supabase, p.photo_paths ?? []);
    const photos = (p.photo_paths ?? [])
        .map((path) => urls.get(path))
        .filter((u): u is string => !!u);

    const blur = p.blur_photos ? "scale-110 blur-xl" : "";

    return (
        <div>
            <Link href="/decouvrir" className="text-sm font-medium text-emerald-700 hover:underline">
                ← Retour à Découvrir
            </Link>

            <div className="mt-4 grid gap-8 md:grid-cols-2">
                <div>
                    <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-emerald-100 ring-1 ring-gray-200">
                        {photos[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={photos[0]} alt={`Photo de ${p.first_name}`} className={`h-full w-full object-cover ${blur}`} />
                        ) : (
                            <div className="flex h-full items-center justify-center text-5xl">👤</div>
                        )}
                        <div className="absolute left-3 top-3 flex gap-1">
                            {p.is_premium && (
                                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-950">
                                    Premium
                                </span>
                            )}
                            {p.verified && (
                                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">
                                    ✓ Vérifié
                                </span>
                            )}
                        </div>
                    </div>

                    {photos.length > 1 && (
                        <div className="mt-3 grid grid-cols-2 gap-3">
                            {photos.slice(1).map((u) => (
                                <div key={u} className="aspect-[3/4] overflow-hidden rounded-xl bg-emerald-100 ring-1 ring-gray-200">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={u} alt={`Photo de ${p.first_name}`} loading="lazy" className={`h-full w-full object-cover ${blur}`} />
                                </div>
                            ))}
                        </div>
                    )}

                    {p.blur_photos && (
                        <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                            🛡️ Cette personne a choisi de flouter ses photos.
                        </p>
                    )}
                </div>

                <ProfileDetails p={p} />
            </div>
        </div>
    );
}