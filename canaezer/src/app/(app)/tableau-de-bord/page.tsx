import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import { setPaused } from "@/app/actions/visibility";
import ProfileCard, { type CardData } from "@/components/profile-card";
import ProfileStats from "@/components/profile-stats";

const VERSES = [
    { text: "L'Éternel Dieu dit: Il n'est pas bon que l'homme soit seul; je lui ferai une aide semblable à lui.", ref: "Genèse 2:18" },
    { text: "Celui qui trouve une femme trouve le bonheur; C'est une grâce qu'il obtient de l'Éternel.", ref: "Proverbes 18:22" },
    { text: "Deux valent mieux qu'un, parce qu'ils retirent un bon salaire de leur travail.", ref: "Ecclésiaste 4:9" },
    { text: "La charité est patiente, elle est pleine de bonté; la charité n'est point envieuse; la charité ne se vante point, elle ne s'enfle point d'orgueil.", ref: "1 Corinthiens 13:4" },
    { text: "Fais de l'Éternel tes délices, Et il te donnera ce que ton cœur désire.", ref: "Psaume 37:4" },
    { text: "Confie-toi en l'Éternel de tout ton cœur, Et ne t'appuie pas sur ta sagesse; Reconnais-le dans toutes tes voies, Et il aplanira tes sentiers.", ref: "Proverbes 3:5-6" },
    { text: "Car je connais les projets que j'ai formés sur vous, dit l'Éternel, projets de paix et non de malheur, afin de vous donner un avenir et de l'espérance.", ref: "Jérémie 29:11" },
];

function verseOfTheDay() {
    const now = new Date();
    const start = Date.UTC(now.getUTCFullYear(), 0, 0);
    const day = Math.floor((now.getTime() - start) / 86400000);
    return VERSES[day % VERSES.length];
}

type Candidate = CardData & { practice_frequency: string };

const TONES = {
    red: "bg-red-50 text-red-800 ring-red-200",
    amber: "bg-amber-50 text-amber-900 ring-amber-200",
};

function Tile({
    href,
    icon,
    label,
    badge = 0,
}: {
    href: string;
    icon: string;
    label: string;
    badge?: number;
}) {
    return (
        <Link
            href={href}
            className="relative rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-gray-200 transition hover:shadow-md"
        >
            {badge > 0 && (
                <span className="absolute right-3 top-3 min-w-[20px] rounded-full bg-red-500 px-1.5 text-xs font-bold leading-5 text-white">
                    {badge > 9 ? "9+" : badge}
                </span>
            )}
            <div className="text-3xl">{icon}</div>
            <p className="mt-1 text-sm font-semibold">{label}</p>
        </Link>
    );
}

export default async function TableauDeBordPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const [{ data: me }, { data: photoRows }, { data: counts }, { data: q }, { data: disc }] =
        await Promise.all([
            supabase
                .from("profiles")
                .select("first_name, bio, confession, country, practice_frequency, paused")
                .eq("id", user.id)
                .single(),
            supabase.from("profile_photos").select("status, reject_reason").eq("user_id", user.id),
            supabase.rpc("unread_counts"),
            supabase.rpc("quota_status"),
            supabase.rpc("discover_profiles", { p_limit: 24 }),
        ]);

    if (!me) redirect("/connexion");

    const photos = (photoRows ?? []) as { status: string; reject_reason: string | null }[];
    const approved = photos.filter((p) => p.status === "approved").length;
    const pending = photos.filter((p) => p.status === "pending").length;
    const rejected = photos.filter((p) => p.status === "rejected");

    // Alerte selon l'état des photos
    let banner: { tone: keyof typeof TONES; text: string; cta: string } | null = null;
    if (approved === 0) {
        if (pending > 0) {
            banner = {
                tone: "amber",
                text: "⏳ Tes photos sont en cours de validation. Ton profil apparaîtra dans Découvrir dès qu'une photo sera validée.",
                cta: "Voir",
            };
        } else if (rejected.length > 0) {
            banner = {
                tone: "red",
                text: `Ta photo a été refusée${rejected[0].reject_reason ? ` : ${rejected[0].reject_reason}` : "."} Envoie-en une autre pour apparaître dans Découvrir.`,
                cta: "Remplacer",
            };
        } else {
            banner = {
                tone: "red",
                text: "Ton profil sans photo passe inaperçu. Ajoute une photo pour apparaître dans la recherche et recevoir des demandes.",
                cta: "Ajouter",
            };
        }
    }

    // Profil complété
    const checks = [
        { done: true, pts: 40, label: "Parcours d'inscription terminé" },
        { done: approved > 0, pts: 30, label: "Avoir une photo validée" },
        { done: photos.length >= 3, pts: 15, label: "Ajouter trois photos" },
        { done: (me.bio ?? "").trim().length >= 100, pts: 15, label: "Écrire une bio d'au moins 100 caractères" },
    ];
    const percent = checks.reduce((sum, c) => sum + (c.done ? c.pts : 0), 0);
    const missing = checks.filter((c) => !c.done);

    // Compteurs et quota
    const c = Array.isArray(counts) ? counts[0] : null;
    const pendingRequests: number = c?.pending_requests ?? 0;
    const unreadMessages: number = c?.unread_messages ?? 0;
    const quota = Array.isArray(q) ? q[0] : null;
    const unlimited = quota?.daily_limit === -1;
    const limit: number = quota?.daily_limit ?? 5;
    const left = Math.max(limit - (quota?.used_today ?? 0), 0);

    // Sélection : même confession d'abord, puis même pays, puis même pratique
    const candidates = (disc ?? []) as Candidate[];
    const selection = candidates
        .map((p) => ({
            p,
            score:
                (p.confession === me.confession ? 3 : 0) +
                (p.country === me.country ? 2 : 0) +
                (p.practice_frequency === me.practice_frequency ? 1 : 0),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);
    const urls = await signedPhotoUrls(supabase, selection.map((s) => s.p.photo_path));

    const verse = verseOfTheDay();

    return (
        <div className="space-y-5">
            {banner && (
                <Link
                    href="/mon-profil"
                    className={`flex items-center justify-between gap-3 rounded-2xl p-4 text-sm ring-1 ${TONES[banner.tone]}`}
                >
                    <span>{banner.text}</span>
                    <span className="shrink-0 font-semibold">{banner.cta} →</span>
                </Link>
            )}

            {me.paused && (
                <div className="rounded-2xl bg-sky-50 p-4 text-sm text-sky-900 ring-1 ring-sky-200">
                    ⏸️ Ton profil est en pause : tu n&apos;apparais plus dans Découvrir. Tes conversations restent ouvertes.
                </div>
            )}

            <section className="rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 p-6 text-white shadow">
                <h1 className="text-2xl font-bold">
                    Bienvenue{me.first_name ? `, ${me.first_name}` : ""} 🙏
                </h1>
                <p className="mt-1 text-sm text-emerald-100">
                    Que ta recherche se fasse dans la foi, la patience et le respect.
                </p>

                <div className="mt-5 flex items-baseline justify-between">
                    <span className="text-sm font-medium">Profil complété</span>
                    <span className="text-2xl font-bold">{percent}%</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-white/25">
                    <div className="h-2 rounded-full bg-white" style={{ width: `${percent}%` }} />
                </div>

                {missing.length > 0 ? (
                    <ul className="mt-4 space-y-1 text-sm">
                        {missing.map((m) => (
                            <li key={m.label}>
                                <Link href="/mon-profil" className="underline-offset-2 hover:underline">
                                    → {m.label} (+{m.pts} %)
                                </Link>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-4 text-sm">Ton profil est complet ✅</p>
                )}
            </section>

            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Verset du jour
                </p>
                <p className="mt-2 italic leading-relaxed text-gray-700">« {verse.text} »</p>
                <p className="mt-2 text-sm font-semibold text-emerald-700">{verse.ref}</p>
            </section>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Tile href="/messages" icon="💬" label="Messages" badge={unreadMessages} />
                <Tile href="/demandes" icon="💌" label="Demandes" badge={pendingRequests} />
                <Tile href="/visiteurs" icon="👁️" label="Visiteurs" />
                <Tile href="/favoris" icon="⭐" label="Favoris" />
            </div>

            <ProfileStats />

            <div className="grid gap-4 md:grid-cols-2">
                <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                    <h2 className="font-semibold">Demandes aujourd&apos;hui</h2>
                    {unlimited ? (
                        <p className="mt-2 text-sm font-medium text-emerald-800">Illimitées (Premium) ✨</p>
                    ) : (
                        <>
                            <div className="mt-2 flex items-baseline justify-between">
                                <p className="text-sm text-gray-600">
                                    {left} demande{left > 1 ? "s" : ""} restante{left > 1 ? "s" : ""}
                                </p>
                                <p className="text-2xl font-bold text-emerald-700">
                                    {left}
                                    <span className="text-sm font-normal text-gray-500">/{limit}</span>
                                </p>
                            </div>
                            <div className="mt-2 h-2 rounded-full bg-gray-200">
                                <div
                                    className="h-2 rounded-full bg-emerald-600"
                                    style={{ width: `${(left / limit) * 100}%` }}
                                />
                                <Link href="/academie" className="block rounded-2xl bg-amber-50 p-5 ring-1 ring-amber-200">
                                    <p className="font-semibold">📖 Académie du mariage</p>
                                    <p className="text-sm text-gray-600">Apprends et prépare-toi →</p>
                                </Link>
                            </div>
                        </>
                    )}
                </section>

                <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                    <h2 className="font-semibold">Visibilité du profil</h2>
                    <form action={setPaused} className="mt-3 grid grid-cols-2 gap-2">
                        <button
                            name="paused"
                            value="false"
                            className={`rounded-xl border-2 px-3 py-3 text-sm font-semibold ${!me.paused
                                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                                : "border-gray-200 bg-white text-gray-600 hover:border-emerald-300"
                                }`}
                        >
                            👁️ Profil actif
                        </button>
                        <button
                            name="paused"
                            value="true"
                            className={`rounded-xl border-2 px-3 py-3 text-sm font-semibold ${me.paused
                                ? "border-sky-500 bg-sky-50 text-sky-800"
                                : "border-gray-200 bg-white text-gray-600 hover:border-sky-300"
                                }`}
                        >
                            ⏸️ En pause
                        </button>
                    </form>
                    <p className="mt-2 text-xs text-gray-500">
                        En pause, tu n&apos;apparais plus dans Découvrir. Tes conversations restent ouvertes.
                    </p>
                </section>
            </div>

            <section>
                <div className="flex items-end justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-bold">Des profils pour toi ✨</h2>
                        <p className="text-sm text-gray-600">
                            Classés selon ta confession, ton pays et ta pratique.
                        </p>
                    </div>
                    <Link href="/decouvrir" className="shrink-0 text-sm font-semibold text-emerald-700 hover:underline">
                        Voir tout →
                    </Link>
                </div>

                {selection.length === 0 ? (
                    <div className="mt-4 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200">
                        <div className="text-4xl">🌱</div>
                        <p className="mt-3 font-semibold">Aucun profil à te proposer pour le moment</p>
                        <p className="mt-1 text-sm text-gray-600">
                            Les profils apparaissent dès que leurs photos sont validées. Reviens bientôt.
                        </p>
                    </div>
                ) : (
                    <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                        {selection.map(({ p }) => (
                            <ProfileCard
                                key={p.id}
                                c={p}
                                url={p.photo_path ? urls.get(p.photo_path) : undefined}
                                sameFaith={p.confession === me.confession}
                            />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}