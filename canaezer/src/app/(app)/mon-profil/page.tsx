import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import { updateBio } from "@/app/actions/profile";
import PhotoManager, { type Slot } from "@/components/photo-manager";
import ProfileDetails, {
    ageFromBirthDate,
    type ProfileData,
} from "@/components/profile-details";

type Search = Record<string, string | string[] | undefined>;

export default async function MonProfilPage({
    searchParams,
}: {
    searchParams: Promise<Search>;
}) {
    const sp = await searchParams;
    const saved = sp.ok === "bio";
    const failed = sp.erreur === "bio";

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const [{ data: row }, { data: photoRows }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase
            .from("profile_photos")
            .select("position, storage_path, status, reject_reason")
            .eq("user_id", user.id)
            .order("position"),
    ]);

    if (!row) redirect("/connexion");

    const photos = photoRows ?? [];
    const urls = await signedPhotoUrls(supabase, photos.map((r) => r.storage_path));

    const slots: Slot[] = [1, 2, 3].map((pos) => {
        const ph = photos.find((x) => x.position === pos);
        return {
            position: pos,
            url: ph ? urls.get(ph.storage_path) ?? null : null,
            status: ph?.status ?? null,
            reason: ph?.reject_reason ?? null,
        };
    });

    const profile: ProfileData = {
        first_name: row.first_name ?? "",
        age_years: row.birth_date ? ageFromBirthDate(row.birth_date) : 0,
        height_cm: row.height_cm ?? null,
        country: row.country ?? "",
        region: row.region ?? "",
        residence_type: row.residence_type ?? "",
        origin_country: row.origin_country ?? null,
        confession: row.confession ?? "",
        practice_frequency: row.practice_frequency ?? "",
        marital_status: row.marital_status ?? "",
        education: row.education ?? "",
        profession: row.profession ?? "",
        wants_children: row.wants_children ?? "",
        marriage_values: row.marriage_values ?? [],
        seeking_traits: row.seeking_traits ?? [],
        bio: row.bio ?? null,
    };

    return (
        <div>
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Mon profil 👤</h1>
                <Link
                    href="/parametres"
                    className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
                >
                    ⚙️ Paramètres
                </Link>
            </div>

            <div className="mt-5 grid gap-8 md:grid-cols-2">
                <div>
                    <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
                        Mes photos
                    </h2>
                    <PhotoManager userId={user.id} slots={slots} />

                    <h2 className="mb-2 mt-8 text-sm font-semibold uppercase tracking-wide text-gray-500">
                        Ma bio
                    </h2>
                    <form action={updateBio} className="space-y-3">
                        <textarea
                            name="bio"
                            defaultValue={row.bio ?? ""}
                            maxLength={1000}
                            rows={8}
                            className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm leading-relaxed text-gray-900 focus:border-emerald-600 focus:outline-none"
                        />
                        <button
                            type="submit"
                            className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                        >
                            Enregistrer ma bio
                        </button>
                        {saved && (
                            <p className="rounded-lg bg-emerald-100 p-3 text-sm text-emerald-800">
                                Bio enregistrée ✅
                            </p>
                        )}
                        {failed && (
                            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                                La bio doit contenir au moins 20 caractères.
                            </p>
                        )}
                    </form>
                </div>

                <ProfileDetails p={profile} hideBio />
            </div>
        </div>
    );
}