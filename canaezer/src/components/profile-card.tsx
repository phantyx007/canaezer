/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { CONFESSION, labelOf } from "@/lib/onboarding/options";

export type CardData = {
    id: string;
    first_name: string;
    age_years: number;
    country: string;
    region: string;
    confession: string;
    verified: boolean;
    is_premium: boolean;
    photo_path: string | null;
};

export default function ProfileCard({
    c,
    url,
    sameFaith = false,
}: {
    c: CardData;
    url?: string;
    sameFaith?: boolean;
}) {
    return (
        <Link
            href={`/decouvrir/${c.id}`}
            className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 transition hover:shadow-md"
        >
            <div className="relative aspect-[3/4] overflow-hidden bg-emerald-100">
                {url ? (
                    <img
                        src={url}
                        alt={`Photo de ${c.first_name}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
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
                    {sameFaith ? "✝️ Même confession" : labelOf(CONFESSION, c.confession)}
                </p>
            </div>
        </Link>
    );
}