/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { MapPin, Church } from "lucide-react";
import FavoriteStar from "@/components/favorite-star";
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

export default function ProfileCard({ c, url, sameFaith = false }: { c: CardData; url?: string; sameFaith?: boolean }) {
    return (
        <div className="relative overflow-hidden rounded-2xl bg-white ring-1 ring-gray-200 transition hover:shadow-xl">
            <Link href={`/decouvrir/${c.id}`} className="block">
                <div className="relative aspect-[4/5] bg-emerald-100">
                    {url ? (
                        <img src={url} alt={`Photo de ${c.first_name}`} loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                        <div className="flex h-full items-center justify-center text-6xl font-bold text-emerald-700">
                            {c.first_name.charAt(0).toUpperCase()}
                        </div>
                    )}
                    {c.is_premium && (
                        <span className="absolute left-2 top-2 rounded-lg bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                            👑 PREMIUM
                        </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-12 text-white">
                        <p className="truncate font-bold">
                            {c.first_name} <span className="font-normal">{c.age_years}</span>
                            {c.verified && " ✓"}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs">
                            <MapPin size={13} className="shrink-0" />
                            <span className="truncate">{c.region}</span>
                        </p>
                    </div>
                </div>
                <p className="flex items-center gap-1.5 px-3 py-2.5 text-xs text-gray-600">
                    <Church size={14} className="shrink-0" />
                    <span className="truncate">{sameFaith ? "Même confession" : labelOf(CONFESSION, c.confession)}</span>
                </p>
            </Link>
            <FavoriteStar targetId={c.id} />
        </div>
    );
}