import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setBlur, unblockUser } from "@/app/actions/safety";

type Search = Record<string, string | string[] | undefined>;
type Blocked = { blocked_id: string; first_name: string | null };

export default async function ParametresPage({
    searchParams,
}: {
    searchParams: Promise<Search>;
}) {
    const sp = await searchParams;
    const saved = sp.ok === "1";

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const [{ data: me }, { data: blocks }] = await Promise.all([
        supabase.from("profiles").select("blur_photos").eq("id", user.id).single(),
        supabase.rpc("my_blocks"),
    ]);

    const list = (blocks ?? []) as Blocked[];

    return (
        <div className="mx-auto max-w-2xl">
            <Link href="/mon-profil" className="text-sm font-medium text-emerald-700 hover:underline">
                ← Mon profil
            </Link>
            <h1 className="mt-3 text-2xl font-bold">Paramètres ⚙️</h1>

            <section className="mt-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                <h2 className="font-semibold">Pudeur</h2>
                <form action={setBlur} className="mt-3 space-y-3">
                    <label className="flex items-start gap-3 text-sm">
                        <input type="checkbox" name="blur" defaultChecked={!!me?.blur_photos} className="mt-1" />
                        <span>
                            Flouter mes photos tant que je n&apos;ai pas accepté un contact. Les autres ne reçoivent
                            alors qu&apos;une version floue de mes photos.
                        </span>
                    </label>
                    <button
                        type="submit"
                        className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                        Enregistrer
                    </button>
                    {saved && (
                        <p className="rounded-lg bg-emerald-100 p-3 text-sm text-emerald-800">
                            Paramètre enregistré ✅
                        </p>
                    )}
                </form>
            </section>

            <section className="mt-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                <h2 className="font-semibold">Personnes bloquées</h2>
                {list.length === 0 && (
                    <p className="mt-2 text-sm text-gray-600">Tu n&apos;as bloqué personne.</p>
                )}
                <ul className="mt-3 space-y-2">
                    {list.map((b) => (
                        <li key={b.blocked_id} className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
                            <span className="text-sm font-medium">{b.first_name ?? "Profil"}</span>
                            <form action={unblockUser}>
                                <input type="hidden" name="user_id" value={b.blocked_id} />
                                <button className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-gray-700 ring-1 ring-gray-200 hover:bg-gray-100">
                                    Débloquer
                                </button>
                            </form>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}