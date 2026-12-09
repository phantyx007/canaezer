import Link from "next/link";
import { LayoutGrid, Layers } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import SwipeDeck, { type DeckCard } from "@/components/swipe-deck";
import ProfileCard from "@/components/profile-card";
import {
    CONFESSION, COUNTRIES_AFRICA, COUNTRIES_DIASPORA, PRACTICE, values,
} from "@/lib/onboarding/options";

type Card = DeckCard & {
    photo_path: string | null;
    created_at: string;
    confession: string;
    verified: boolean;
    is_premium: boolean;
};

type Search = Record<string, string | string[] | undefined>;

const PAGE_SIZE = 20;
const ALL_COUNTRIES = [...COUNTRIES_AFRICA, ...COUNTRIES_DIASPORA];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELD = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const pick = (v: string | undefined, allowed: readonly string[]) =>
    v && allowed.includes(v) ? v : null;

function clampAge(v: string | undefined, fallback: number) {
    const n = Number(v);
    return Number.isInteger(n) && n >= 18 && n <= 90 ? n : fallback;
}

export default async function DecouvrirPage({ searchParams }: { searchParams: Promise<Search> }) {
    const sp = await searchParams;

    const cartes = one(sp.vue) === "cartes";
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
    const withUrl = cards.map((c) => ({ ...c, url: c.photo_path ? urls.get(c.photo_path) : undefined }));

    // Filtres conservés d'une page à l'autre
    const filters = new URLSearchParams();
    if (minAge !== 18) filters.set("amin", String(minAge));
    if (maxAge !== 90) filters.set("amax", String(maxAge));
    if (country) filters.set("pays", country);
    if (confession) filters.set("conf", confession);
    if (practice) filters.set("prat", practice);

    const withView = (view: "grille" | "cartes") => {
        const p = new URLSearchParams(filters);
        if (view === "cartes") p.set("vue", "cartes");
        return `/decouvrir?${p}`;
    };

    const last = cards[cards.length - 1];
    const next = new URLSearchParams(filters);
    if (cartes) next.set("vue", "cartes");
    if (hasMore && last) {
        next.set("cc", last.created_at);
        next.set("ci", last.id);
    }
    const start = new URLSearchParams(filters);
    if (cartes) start.set("vue", "cartes");

    const toggle = (on: boolean) =>
        `flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold ${on ? "bg-emerald-700 text-white" : "text-gray-600"}`;

    return (
        <div>
            <div className="mx-auto flex w-fit gap-1 rounded-xl bg-white p-1 ring-1 ring-gray-200">
                <Link href={withView("grille")} className={toggle(!cartes)}><LayoutGrid size={16} /> Grille</Link>
                <Link href={withView("cartes")} className={toggle(cartes)}><Layers size={16} /> Cartes</Link>
            </div>

            <details className="mx-auto mt-4 max-w-sm">
                <summary className="mx-auto w-fit cursor-pointer list-none rounded-full bg-white px-5 py-2 text-sm font-semibold ring-1 ring-gray-200">
                    ⚙️ Filtres
                </summary>
                <form method="get" action="/decouvrir" className="mt-3 grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 ring-1 ring-gray-200">
                    {cartes && <input type="hidden" name="vue" value="cartes" />}
                    <label className="text-xs font-semibold">Âge min
                        <input name="amin" type="number" min={18} max={90} defaultValue={minAge} className={FIELD} />
                    </label>
                    <label className="text-xs font-semibold">Âge max
                        <input name="amax" type="number" min={18} max={90} defaultValue={maxAge} className={FIELD} />
                    </label>
                    <label className="col-span-2 text-xs font-semibold">Pays
                        <select name="pays" defaultValue={country ?? ""} className={FIELD}>
                            <option value="">Tous</option>
                            <optgroup label="Afrique">
                                {COUNTRIES_AFRICA.map((c) => <option key={`a-${c}`} value={c}>{c}</option>)}
                            </optgroup>
                            <optgroup label="Diaspora">
                                {COUNTRIES_DIASPORA.map((c) => <option key={`d-${c}`} value={c}>{c}</option>)}
                            </optgroup>
                        </select>
                    </label>
                    <label className="text-xs font-semibold">Confession
                        <select name="conf" defaultValue={confession ?? ""} className={FIELD}>
                            <option value="">Toutes</option>
                            {CONFESSION.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    </label>
                    <label className="text-xs font-semibold">Pratique
                        <select name="prat" defaultValue={practice ?? ""} className={FIELD}>
                            <option value="">Toutes</option>
                            {PRACTICE.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    </label>
                    <button type="submit" className="rounded-lg bg-emerald-700 py-2 text-sm font-semibold text-white">Filtrer</button>
                    <Link href={cartes ? "/decouvrir?vue=cartes" : "/decouvrir"} className="rounded-lg bg-gray-100 py-2 text-center text-sm">Réinitialiser</Link>
                </form>
            </details>

            {error ? (
                <p className="mt-6 text-center text-sm text-red-700">Impossible de charger les profils. Réessaie dans un instant.</p>
            ) : cards.length === 0 ? (
                <p className="mt-8 text-center text-gray-600">🌱 Aucun profil à afficher. Élargis tes filtres ou reviens bientôt.</p>
            ) : cartes ? (
                <SwipeDeck key={`${start}-${cards[0].id}`} cards={withUrl} />
            ) : (
                <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                    {withUrl.map((c) => (
                        <ProfileCard key={c.id} c={c} url={c.url} />
                    ))}
                </div>
            )}

            <div className="mt-6 flex justify-center gap-4 text-sm font-semibold text-emerald-700">
                {cursorOk && <Link href={`/decouvrir?${start}`}>↑ Retour au début</Link>}
                {hasMore && <Link href={`/decouvrir?${next}`}>Voir la suite →</Link>}
            </div>
        </div>
    );
}