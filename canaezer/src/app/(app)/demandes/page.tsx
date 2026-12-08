import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import { respondRequest } from "@/app/actions/contacts";
import Avatar from "@/components/avatar";
import { CONFESSION, labelOf } from "@/lib/onboarding/options";

type Row = {
    request_id: string;
    status: string;
    message: string | null;
    created_at: string;
    other_id: string;
    first_name: string;
    age_years: number;
    country: string;
    region: string;
    confession: string;
    verified: boolean;
    is_premium: boolean;
    blur_photos: boolean;
    photo_path: string | null;
};

type Search = Record<string, string | string[] | undefined>;

const STATUS: Record<string, { label: string; cls: string }> = {
    pending: { label: "En attente", cls: "bg-amber-100 text-amber-800" },
    accepted: { label: "Acceptée", cls: "bg-emerald-100 text-emerald-800" },
    declined: { label: "Non retenue", cls: "bg-gray-100 text-gray-600" },
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function DemandesPage({
    searchParams,
}: {
    searchParams: Promise<Search>;
}) {
    const sp = await searchParams;
    const sent = one(sp.onglet) === "envoyees";

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const [{ data }, { data: q }] = await Promise.all([
        supabase.rpc("my_requests", { p_box: sent ? "sent" : "received" }),
        supabase.rpc("quota_status"),
    ]);

    const rows = (data ?? []) as Row[];
    const quota = Array.isArray(q) ? q[0] : null;
    const urls = await signedPhotoUrls(supabase, rows.map((r) => r.photo_path));

    const unlimited = quota?.daily_limit === -1;
    const limit: number = quota?.daily_limit ?? 5;
    const used: number = quota?.used_today ?? 0;
    const left = Math.max(limit - used, 0);

    const tab = (active: boolean) =>
        `rounded-lg px-4 py-2 text-sm font-semibold ${active ? "bg-emerald-700 text-white" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
        }`;

    return (
        <div className="mx-auto max-w-2xl">
            <h1 className="text-2xl font-bold">Demandes 💌</h1>

            <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
                {unlimited ? (
                    <p className="text-sm font-medium text-emerald-800">
                        Demandes illimitées (Premium) ✨
                    </p>
                ) : (
                    <>
                        <div className="flex items-baseline justify-between">
                            <p className="text-sm font-medium">Demandes restantes aujourd&apos;hui</p>
                            <p className="text-lg font-bold text-emerald-700">
                                {left}
                                <span className="text-sm font-normal text-gray-500">/{limit}</span>
                            </p>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-gray-200">
                            <div
                                className="h-2 rounded-full bg-emerald-600"
                                style={{ width: `${(left / limit) * 100}%` }}
                            />
                        </div>
                    </>
                )}
            </div>

            <div className="mt-5 flex gap-2">
                <Link href="/demandes" className={tab(!sent)}>Reçues</Link>
                <Link href="/demandes?onglet=envoyees" className={tab(sent)}>Envoyées</Link>
            </div>

            {rows.length === 0 && (
                <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200">
                    <div className="text-4xl">{sent ? "📤" : "📭"}</div>
                    <p className="mt-3 font-semibold">
                        {sent ? "Tu n'as pas encore envoyé de demande" : "Aucune demande en attente"}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                        {sent
                            ? "Parcours Découvrir et écris à quelqu'un qui te ressemble."
                            : "Les demandes que tu reçois apparaissent ici."}
                    </p>
                </div>
            )}

            <ul className="mt-5 space-y-3">
                {rows.map((r) => {
                    const st = STATUS[r.status] ?? STATUS.pending;
                    const url = r.photo_path ? urls.get(r.photo_path) : undefined;
                    const date = new Date(r.created_at).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "long",
                    });

                    return (
                        <li key={r.request_id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
                            <div className="flex items-center gap-3">
                                <Avatar url={url} name={r.first_name} blur={r.blur_photos && r.status !== "accepted"} />
                                <div className="min-w-0 flex-1">
                                    <Link href={`/decouvrir/${r.other_id}`} className="font-semibold hover:underline">
                                        {r.first_name}, {r.age_years}
                                        {r.verified && <span className="ml-1 text-emerald-600">✓</span>}
                                    </Link>
                                    <p className="truncate text-sm text-gray-600">
                                        {r.region} · {r.country}
                                    </p>
                                    <p className="text-xs text-emerald-700">{labelOf(CONFESSION, r.confession)}</p>
                                </div>
                                <div className="text-right">
                                    {sent && (
                                        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${st.cls}`}>
                                            {st.label}
                                        </span>
                                    )}
                                    <p className="mt-1 text-xs text-gray-400">{date}</p>
                                </div>
                            </div>

                            {r.message && (
                                <p className="mt-3 rounded-xl bg-gray-50 p-3 text-sm italic text-gray-700">
                                    « {r.message} »
                                </p>
                            )}

                            {!sent && (
                                <form action={respondRequest} className="mt-3 flex gap-2">
                                    <input type="hidden" name="request_id" value={r.request_id} />
                                    <button
                                        name="decision"
                                        value="accept"
                                        className="flex-1 rounded-xl bg-emerald-700 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                                    >
                                        Accepter
                                    </button>
                                    <button
                                        name="decision"
                                        value="decline"
                                        className="flex-1 rounded-xl bg-gray-100 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200"
                                    >
                                        Décliner
                                    </button>
                                </form>
                            )}

                            {sent && r.status === "accepted" && (
                                <Link
                                    href={`/messages/${r.request_id}`}
                                    className="mt-3 block rounded-xl bg-emerald-700 py-2 text-center text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    Ouvrir la conversation
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}