import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import { reviewPhoto } from "@/app/actions/admin";
import { REJECT_REASONS } from "@/lib/moderation";

type Row = {
    photo_id: string;
    user_id: string;
    storage_path: string;
    pos: number;
    created_at: string;
    first_name: string | null;
    gender: string | null;
    age_years: number | null;
    country: string | null;
    region: string | null;
    profession: string | null;
};

export default async function AdminPhotosPage() {
    const supabase = await createClient();
    const { data } = await supabase.rpc("admin_pending_photos", { p_limit: 20 });
    const rows = (data ?? []) as Row[];
    const urls = await signedPhotoUrls(supabase, rows.map((r) => r.storage_path));

    if (rows.length === 0) {
        return (
            <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200">
                <div className="text-4xl">🎉</div>
                <p className="mt-3 font-semibold">Aucune photo en attente</p>
                <p className="mt-1 text-sm text-gray-600">Tout est à jour.</p>
            </div>
        );
    }

    return (
        <div>
            <p className="mb-4 text-sm text-gray-600">
                Les 20 plus anciennes photos en attente. Valide uniquement les photos réelles, nettes, où le
                visage est visible et qui appartiennent bien à la personne.
            </p>

            <div className="grid gap-5 sm:grid-cols-2">
                {rows.map((r) => {
                    const url = urls.get(r.storage_path);
                    return (
                        <div key={r.photo_id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
                            <div className="aspect-[3/4] overflow-hidden rounded-xl bg-emerald-100">
                                {url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={url} alt="Photo à valider" className="h-full w-full object-cover" />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-sm text-gray-500">
                                        Image indisponible
                                    </div>
                                )}
                            </div>

                            <p className="mt-3 font-semibold">
                                {r.first_name ?? "Sans prénom"}
                                {r.age_years ? `, ${r.age_years} ans` : ""} ·{" "}
                                {r.gender === "homme" ? "Homme" : r.gender === "femme" ? "Femme" : "?"}
                            </p>
                            <p className="text-sm text-gray-600">
                                {[r.region, r.country].filter(Boolean).join(", ")}
                                {r.profession ? ` · ${r.profession}` : ""}
                            </p>
                            <p className="text-xs text-gray-400">
                                Photo {r.pos} · envoyée le{" "}
                                {new Date(r.created_at).toLocaleDateString("fr-FR", {
                                    day: "numeric",
                                    month: "long",
                                })}
                            </p>

                            <form action={reviewPhoto} className="mt-3 space-y-2">
                                <input type="hidden" name="photo_id" value={r.photo_id} />
                                <button
                                    name="decision"
                                    value="approve"
                                    className="w-full rounded-xl bg-emerald-700 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    ✓ Valider
                                </button>
                                <div className="flex gap-2">
                                    <select
                                        name="reason"
                                        defaultValue={REJECT_REASONS[0]}
                                        className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs text-gray-900"
                                    >
                                        {REJECT_REASONS.map((m) => (
                                            <option key={m} value={m}>
                                                {m}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        name="decision"
                                        value="reject"
                                        className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                                    >
                                        Refuser
                                    </button>
                                </div>
                            </form>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}