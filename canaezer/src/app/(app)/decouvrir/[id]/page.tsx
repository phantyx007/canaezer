import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import ProfileDetails, { type ProfileData } from "@/components/profile-details";
import ContactBox from "@/components/contact-box";
import { toggleFavorite } from "@/app/actions/favorites";
import ReportBlock from "@/components/report-block";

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
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const [{ data }, { data: rel }] = await Promise.all([
        supabase.rpc("get_profile", { target: id }),
        supabase
            .from("contact_requests")
            .select("id, sender_id, receiver_id, status")
            .or(
                `and(sender_id.eq.${user.id},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${user.id})`
            )
            .limit(1)
            .maybeSingle(),
    ]);

    const p = (Array.isArray(data) ? data[0] : null) as FullProfile | null;
    if (!p) notFound();
    await supabase.rpc("record_view", { p_target: id });

    const { data: fav } = await supabase
        .from("favorites").select("target_id")
        .eq("user_id", user.id).eq("target_id", id).maybeSingle();

    const connected = rel?.status === "accepted";
    const mine = rel?.sender_id === user.id;

    let remaining: number | null = null;
    if (!rel) {
        const { data: q } = await supabase.rpc("quota_status");
        const quota = Array.isArray(q) ? q[0] : null;
        remaining =
            quota && quota.daily_limit !== -1
                ? Math.max(quota.daily_limit - quota.used_today, 0)
                : null;
    }

    const urls = await signedPhotoUrls(supabase, p.photo_paths ?? []);
    const photos = (p.photo_paths ?? [])
        .map((path) => urls.get(path))
        .filter((u): u is string => !!u);

    const blur = p.blur_photos && !connected ? "scale-110 blur-xl" : "";

    let contact: React.ReactNode;
    if (!rel) {
        contact = <ContactBox targetId={id} firstName={p.first_name} remaining={remaining} />;
    } else if (connected) {
        contact = (
            <Link
                href={`/messages/${rel.id}`}
                className="mt-6 block rounded-xl bg-emerald-700 py-3 text-center font-semibold text-white hover:bg-emerald-800"
            >
                💬 Ouvrir la conversation
            </Link>
        );
    } else if (rel.status === "pending" && mine) {
        contact = (
            <div className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
                ⏳ Ta demande est envoyée. Tu seras prévenu(e) quand elle sera acceptée.
            </div>
        );
    } else if (rel.status === "pending") {
        contact = (
            <Link
                href="/demandes"
                className="mt-6 block rounded-xl bg-emerald-700 py-3 text-center font-semibold text-white hover:bg-emerald-800"
            >
                💌 {p.first_name} t&apos;a écrit, réponds dans Demandes
            </Link>
        );
    } else if (mine) {
        contact = (
            <div className="mt-6 rounded-2xl bg-gray-100 p-4 text-sm text-gray-700">
                Cette demande n&apos;a pas abouti.
            </div>
        );
    } else {
        contact = (
            <div className="mt-6 rounded-2xl bg-gray-100 p-4 text-sm text-gray-700">
                Tu as décliné la demande de cette personne.
            </div>
        );
    }

    return (
        <div>
            <Link href="/decouvrir" className="text-sm font-medium text-emerald-700 hover:underline">
                ← Retour à Découvrir
            </Link>

            <form action={toggleFavorite} className="float-right">
                <input type="hidden" name="targetId" value={id} />
                <input type="hidden" name="favorite" value={String(!!fav)} />
                <button className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-gray-200">
                    {fav ? "★ Retirer des favoris" : "☆ Ajouter aux favoris"}
                </button>
            </form>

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

                    {p.blur_photos && !connected && (
                        <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                            🛡️ Cette personne a choisi de flouter ses photos. Elles seront visibles une fois en contact.
                        </p>
                    )}
                </div>

                <div>
                    <ProfileDetails p={p} />
                    {contact}
                    <ReportBlock targetId={id} firstName={p.first_name} />
                </div>
            </div>
        </div>
    );
}