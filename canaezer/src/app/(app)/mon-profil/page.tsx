import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import { updateBio } from "@/app/actions/profile";
import ProfileDetails, {
    ageFromBirthDate,
    type ProfileData,
} from "@/components/profile-details";

type Search = Record<string, string | string[] | undefined>;

const STATUS: Record<string, { label: string; cls: string }> = {
    pending: { label: "En validation", cls: "bg-amber-100 text-amber-800" },
    approved: { label: "Validée", cls: "bg-emerald-100 text-emerald-800" },
    rejected: { label: "Refusée", cls: "bg-red-100 text-red-800" },
};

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
            .select("position, storage_path, status")
            .eq("user_id", user.id)
            .order("position"),
    ]);

    if (!row) redirect("/connexion");

    const photos = photoRows ?? [];
    const urls = await signedPhotoUrls(supabase, photos.map((r) => r.storage_path));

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
            <h1 className="text-2xl font-bold">Mon profil 👤</h1>

            <div className="mt-5 grid gap-8 md:grid-cols-2">
                <div>
                    <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
                        Mes photos
                    </h2>
                    <div className="grid grid-cols-3 gap-3">
                        {photos.map((ph) => {
                            const url = urls.get(ph.storage_path);
                            const st = STATUS[ph.status] ?? STATUS.pending;
                            return (
                                <div key={ph.position}>
                                    <div className="aspect-[3/4] overflow-hidden rounded-xl bg-emerald-100 ring-1 ring-gray-200">
                                        {url && (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={url} alt={`Photo ${ph.position}`} className="h-full w-full object-cover" />
                                        )}
                                    </div>
                                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${st.cls}`}>
                                        {st.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                    <p className="mt-3 text-xs text-gray-500">
                        Ton profil apparaît dans Découvrir dès qu&apos;une photo est validée.
                    </p>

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