import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const { data: me } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .single();
    if (!me?.is_admin) notFound();

    const { data } = await supabase.rpc("admin_counts");
    const c = Array.isArray(data) ? data[0] : null;
    const photos: number = c?.pending_photos ?? 0;
    const reports: number = c?.open_reports ?? 0;

    const tab =
        "flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50";
    const badge = "rounded-full bg-red-500 px-2 text-xs font-bold text-white";

    return (
        <div>
            <h1 className="text-2xl font-bold">Administration 🛡️</h1>
            <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/admin" className={tab}>
                    Photos {photos > 0 && <span className={badge}>{photos}</span>}
                </Link>
                <Link href="/admin/signalements" className={tab}>
                    Signalements {reports > 0 && <span className={badge}>{reports}</span>}
                </Link>
                <Link href="/admin/annonces" className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
                    📢 Annonces
                </Link>
            </div>
            <div className="mt-6">{children}</div>
        </div>
    );
}