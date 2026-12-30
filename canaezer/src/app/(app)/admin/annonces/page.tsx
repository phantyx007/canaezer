import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function publish(formData: FormData) {
    "use server";
    const supabase = await createClient();
    await supabase.rpc("publish_announcement", {
        p_title: String(formData.get("title") ?? ""),
        p_body: String(formData.get("body") ?? ""),
    });
    redirect("/admin/annonces?envoye=1");
}

export default async function AnnoncesPage({
    searchParams,
}: {
    searchParams: Promise<{ envoye?: string }>;
}) {
    const { envoye } = await searchParams;
    const supabase = await createClient();
    const { data: me } = await supabase.from("profiles").select("is_admin").single();
    if (!me?.is_admin) redirect("/tableau-de-bord");

    const { data } = await supabase
        .from("announcements").select("*").order("created_at", { ascending: false }).limit(20);

    return (
        <div className="mx-auto max-w-lg">
            <h1 className="text-2xl font-bold">Annonces aux membres</h1>

            {envoye && (
                <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
                    Annonce envoyée à tous les membres ✅
                </p>
            )}

            <form action={publish} className="mt-6 space-y-3 rounded-2xl bg-white p-5 ring-1 ring-gray-200">
                <input
                    name="title" required placeholder="Titre de l'annonce"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <textarea
                    name="body" required rows={4} placeholder="Message..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <button className="w-full rounded-lg bg-emerald-700 py-2 font-semibold text-white">
                    Envoyer à tous les membres
                </button>
            </form>

            <div className="mt-6 space-y-2">
                {(data ?? []).map((a) => (
                    <div key={a.id} className="rounded-xl bg-white p-4 text-sm ring-1 ring-gray-200">
                        <p className="font-semibold">{a.title}</p>
                        <p className="mt-1 text-gray-600">{a.body}</p>
                        <p className="mt-2 text-xs text-gray-400">
                            {new Date(a.created_at).toLocaleString("fr-FR")}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}