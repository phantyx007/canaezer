import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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

export default async function TableauDeBordPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const [{ data: profile }, { data: photos }] = await Promise.all([
        supabase.from("profiles").select("first_name").eq("id", user.id).single(),
        supabase.from("profile_photos").select("status").eq("user_id", user.id),
    ]);

    const list = photos ?? [];
    const approved = list.filter((p) => p.status === "approved").length;
    const pending = list.filter((p) => p.status === "pending").length;
    const verse = verseOfTheDay();

    return (
        <div className="space-y-5">
            <section className="rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 p-6 text-white shadow">
                <h1 className="text-2xl font-bold">
                    Bienvenue{profile?.first_name ? `, ${profile.first_name}` : ""} 🙏
                </h1>
                <p className="mt-1 text-emerald-100">
                    Que ta recherche se fasse dans la foi, la patience et le respect.
                </p>
            </section>

            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Verset du jour
                </p>
                <p className="mt-2 italic leading-relaxed text-gray-700">« {verse.text} »</p>
                <p className="mt-2 text-sm font-semibold text-emerald-700">{verse.ref}</p>
            </section>

            {approved > 0 ? (
                <section className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
                    ✅ Ton profil est visible dans Découvrir.
                </section>
            ) : pending > 0 ? (
                <section className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
                    ⏳ Tes photos sont en cours de validation. Ton profil apparaîtra dans
                    Découvrir dès qu&apos;une photo sera validée.
                </section>
            ) : (
                <section className="rounded-2xl bg-red-50 p-4 text-sm text-red-800 ring-1 ring-red-200">
                    Aucune photo validée pour le moment. Rends-toi dans Mon profil pour voir l&apos;état de tes photos.
                </section>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
                <Link
                    href="/decouvrir"
                    className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 transition hover:shadow-md"
                >
                    <div className="text-3xl">🧭</div>
                    <h2 className="mt-2 text-lg font-semibold">Découvrir des profils</h2>
                    <p className="text-sm text-gray-600">Filtre par âge, pays, confession et pratique.</p>
                </Link>
                <Link
                    href="/mon-profil"
                    className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 transition hover:shadow-md"
                >
                    <div className="text-3xl">👤</div>
                    <h2 className="mt-2 text-lg font-semibold">Mon profil</h2>
                    <p className="text-sm text-gray-600">Vérifie tes photos et personnalise ta bio.</p>
                </Link>
            </div>
        </div>
    );
}