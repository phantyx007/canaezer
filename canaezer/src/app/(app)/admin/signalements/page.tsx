import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import { reactivateUser, resolveReport } from "@/app/actions/admin";
import { reportLabel } from "@/lib/moderation";

type Report = {
    report_id: string;
    reason: string;
    details: string | null;
    created_at: string;
    reporter_name: string | null;
    reported_id: string;
    reported_name: string | null;
    reported_age: number | null;
    reported_place: string | null;
    reported_photo: string | null;
    reported_count: number;
};

type Suspended = {
    user_id: string;
    first_name: string | null;
    country: string | null;
    region: string | null;
};

export default async function SignalementsPage() {
    const supabase = await createClient();
    const [{ data: rep }, { data: sus }] = await Promise.all([
        supabase.rpc("admin_open_reports"),
        supabase.rpc("admin_suspended_users"),
    ]);

    const reports = (rep ?? []) as Report[];
    const suspended = (sus ?? []) as Suspended[];
    const urls = await signedPhotoUrls(supabase, reports.map((r) => r.reported_photo));

    return (
        <div>
            <h2 className="text-lg font-semibold">Signalements ouverts</h2>

            {reports.length === 0 && (
                <div className="mt-3 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200">
                    <div className="text-4xl">🕊️</div>
                    <p className="mt-3 font-semibold">Aucun signalement ouvert</p>
                </div>
            )}

            <div className="mt-3 space-y-4">
                {reports.map((r) => {
                    const url = r.reported_photo ? urls.get(r.reported_photo) : undefined;
                    return (
                        <div key={r.report_id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
                            <div className="flex gap-4">
                                <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-emerald-100">
                                    {url && (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={url} alt="Profil signalé" className="h-full w-full object-cover" />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold">
                                        {r.reported_name ?? "?"}
                                        {r.reported_age ? `, ${r.reported_age} ans` : ""}
                                    </p>
                                    <p className="text-sm text-gray-600">{r.reported_place}</p>
                                    <p className="mt-1 text-sm">
                                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
                                            {reportLabel(r.reason)}
                                        </span>
                                        {r.reported_count > 1 && (
                                            <span className="ml-2 text-xs font-semibold text-red-700">
                                                {r.reported_count} signalements au total
                                            </span>
                                        )}
                                    </p>
                                    <p className="mt-1 text-xs text-gray-400">
                                        Signalé par {r.reporter_name ?? "?"} le{" "}
                                        {new Date(r.created_at).toLocaleDateString("fr-FR", {
                                            day: "numeric",
                                            month: "long",
                                        })}
                                    </p>
                                </div>
                            </div>

                            {r.details && (
                                <p className="mt-3 rounded-xl bg-gray-50 p-3 text-sm italic text-gray-700">
                                    « {r.details} »
                                </p>
                            )}

                            <form action={resolveReport} className="mt-3 flex gap-2">
                                <input type="hidden" name="report_id" value={r.report_id} />
                                <button
                                    name="decision"
                                    value="suspend"
                                    className="flex-1 rounded-xl bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700"
                                >
                                    Suspendre le profil
                                </button>
                                <button
                                    name="decision"
                                    value="dismiss"
                                    className="flex-1 rounded-xl bg-gray-100 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200"
                                >
                                    Classer sans suite
                                </button>
                            </form>
                        </div>
                    );
                })}
            </div>

            <h2 className="mt-10 text-lg font-semibold">Profils suspendus</h2>
            {suspended.length === 0 && (
                <p className="mt-2 text-sm text-gray-600">Aucun profil suspendu.</p>
            )}
            <ul className="mt-3 space-y-2">
                {suspended.map((u) => (
                    <li
                        key={u.user_id}
                        className="flex items-center justify-between rounded-2xl bg-white p-3 shadow-sm ring-1 ring-gray-200"
                    >
                        <div>
                            <p className="font-semibold">{u.first_name ?? "?"}</p>
                            <p className="text-xs text-gray-500">
                                {[u.region, u.country].filter(Boolean).join(", ")}
                            </p>
                        </div>
                        <form action={reactivateUser}>
                            <input type="hidden" name="user_id" value={u.user_id} />
                            <button className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200">
                                Réactiver
                            </button>
                        </form>
                    </li>
                ))}
            </ul>
        </div>
    );
}