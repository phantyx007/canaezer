import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import {
    CONFESSION, COUNTRIES_AFRICA, COUNTRIES_DIASPORA, PRACTICE, labelOf, values,
} from "@/lib/onboarding/options";

type Card = {
    id: string;
    first_name: string;
    age_years: number;
    country: string;
    region: string;
    residence_type: string;
    origin_country: string | null;
    confession: string;
    practice_frequency: string;
    marital_status: string;
    profession: string;
    verified: boolean;
    is_premium: boolean;
    blur_photos: boolean;
    photo_path: string | null;
    created_at: string;
};

type Search = Record<string, string | string[] | undefined>;

const PAGE_SIZE = 12;
const ALL_COUNTRIES = [...COUNTRIES_AFRICA, ...COUNTRIES_DIASPORA];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELD =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-600 focus:outline-none";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const pick = (v: string | undefined, allowed: readonly string[]) =>
    v && allowed.includes(v) ? v : null;

function clampAge(v: string | undefined, fallback: number) {
    const n = Number(v);
    return Number.isInteger(n) && n >= 18 && n <= 90 ? n : fallback;
}

export default async function DecouvrirPage({
    searchParams,
}: {
    searchParams: Promise<Search>;
}) {
    const sp = await searchParams;

    const minAge = clampAge(one(sp.amin), 18);
    const maxAge = Math.max(clampAge(one(sp.amax), 90), minAge);
    const country = pick(one(sp.pays), ALL_COUNTRIES);
    const confession = pick(one(sp.conf), values(CONFESSION));
    const practice = pick(one(sp.prat), values(PRACTICE));

    const cc = one(sp.cc);
    const ci = one(sp.ci);
    const cursorOk = !!cc && !Number.isNaN(Date.parse(cc)) && !!ci && UUID.test(ci);

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("discover_profiles", {
        p_min_age: minAge,
        p_max_age: maxAge,
        p_country: country,
        p_confession: confession,
        p_practice: practice,
        p_cursor_created: cursorOk ? cc : null,
        p_cursor_id: cursorOk ? ci : null,
        p_limit: PAGE_SIZE + 1,
    });

    const rows = (data ?? []) as Card[];
    const hasMore = rows.length > PAGE_SIZE;
    const cards = rows.slice(0, PAGE_SIZE);
    const urls = await signedPhotoUrls(supabase, cards.map((c) => c.photo_path));

    const base = new URLSearchParams();
    if (minAge !== 18) base.set("amin", String(minAge));
    if (maxAge !== 90) base.set("amax", String(maxAge));
    if (country) base.set("pays", country);
    if (confession) base.set("conf", confession);
    if (practice) base.set("prat", practice);

    const last = cards[cards.length - 1];
    const next = new URLSearchParams(base);
    if (hasMore && last) {
        next.set("cc", last.created_at);
        next.set("ci", last.id);
    }
    const nextHref = `/decouvrir?${next.toString()}`;
    const startHref = base.toString() ? `/decouvrir?${base.toString()}` : "/decouvrir";

    return (
        <div>
            <h1 className="text-2xl font-bold">Découvrir 🧭</h1>
            <p className="mt-1 text-sm text-gray-600">
                Des profils sérieux, aux photos validées.
            </p>

            <form
                method="get"
                action="/decouvrir"
                className="mt-5 grid gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 sm:grid-cols-2 lg:grid-cols-6"
            >
                <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-600">Âge min</label>
                    <input name="amin" type="number" min={18} max={90} defaultValue={minAge} className={FIELD} />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-600">Âge max</label>
                    <input name="amax" type="number" min={18} max={90} defaultValue={maxAge} className={FIELD} />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-600">Pays</label>
                    <select name="pays" defaultValue={country ?? ""} className={FIELD}>
                        <option value="">Tous</option>
                        <optgroup label="Afrique">
                            {COUNTRIES_AFRICA.map((c) => (
                                <option key={`a-${c}`} value={c}>{c}</option>
                            ))}
                        </optgroup>
                        <optgroup label="Diaspora">
                            {COUNTRIES_DIASPORA.map((c) => (
                                <option key={`d-${c}`} value={c}>{c}</option>
                            ))}
                        </optgroup>
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-600">Confession</label>
                    <select name="conf" defaultValue={confession ?? ""} className={FIELD}>
                        <option value="">Toutes</option>
                        {CONFESSION.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-600">Pratique</label>
                    <select name="prat" defaultValue={practice ?? ""} className={FIELD}>
                        <option value="">Toutes</option>
                        {PRACTICE.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>
                <div className="flex items-end gap-2">
                    <button
                        type="submit"
                        className="flex-1 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                        Filtrer
                    </button>
                    <Link
                        href="/decouvrir"
                        className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
                    >
                        Réinitialiser
                    </Link>
                </div>
            </form>

            {error && (
                <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                    Impossible de charger les profils. Réessaie dans un instant.
                    <span className="mt-1 block text-xs text-red-500">{error.message}</span>
                </p>
            )}

            {!error && cards.length === 0 && (
                <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200">
                    <div className="text-4xl">🌱</div>
                    <p className="mt-3 font-semibold">Aucun profil à afficher pour le moment</p>
                    <p className="mt-1 text-sm text-gray-600">
                        Les profils apparaissent dès que leurs photos sont validées. Élargis
                        tes filtres ou reviens bientôt.
                    </p>
                </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {cards.map((c) => {
                    const url = c.photo_path ? urls.get(c.photo_path) : undefined;
                    return (
                        <Link
                            key={c.id}
                            href={`/decouvrir/${c.id}`}
                            className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 transition hover:shadow-md"
                        >
                            <div className="relative aspect-[3/4] overflow-hidden bg-emerald-100">
                                {url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={url}
                                        alt={`Photo de ${c.first_name}`}
                                        loading="lazy"
                                        className={`h-full w-full object-cover ${c.blur_photos ? "scale-110 blur-xl" : ""}`}
                                    />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-4xl">👤</div>
                                )}
                                <div className="absolute left-2 top-2 flex gap-1">
                                    {c.is_premium && (
                                        <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-950">
                                            Premium
                                        </span>
                                    )}
                                    {c.verified && (
                                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">
                                            ✓ Vérifié
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="p-3">
                                <p className="font-semibold">
                                    {c.first_name}, {c.age_years}
                                </p>
                                <p className="truncate text-sm text-gray-600">
                                    {c.region} · {c.country}
                                </p>
                                <p className="mt-1 truncate text-xs text-emerald-700">
                                    {labelOf(CONFESSION, c.confession)}
                                </p>
                            </div>
                        </Link>
                    );
                })}
            </div>

            {(hasMore || cursorOk) && (
                <div className="mt-8 flex items-center justify-center gap-4">
                    {cursorOk && (
                        <Link
                            href={startHref}
                            className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
                        >
                            ↑ Retour au début
                        </Link>
                    )}
                    {hasMore && (
                        <Link
                            href={nextHref}
                            className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                        >
                            Voir la suite →
                        </Link>
                    )}
                </div>
            )}
        </div>
    );
}