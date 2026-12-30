import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function AnnouncementPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const supabase = await createClient();
    const { data } = await supabase.from("announcements").select("*").eq("id", id).single();
    if (!data) notFound();

    return (
        <div className="mx-auto max-w-lg">
            <Link href="/notifications" className="text-sm font-medium text-emerald-700 hover:underline">
                ← Retour aux notifications
            </Link>

            <div className="mt-4 rounded-2xl bg-white p-6 ring-1 ring-gray-200">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span className="text-2xl">📢</span>
                    <span>
                        {new Date(data.created_at).toLocaleString("fr-FR", {
                            day: "numeric", month: "long", year: "numeric",
                            hour: "2-digit", minute: "2-digit",
                        })}
                    </span>
                </div>
                <h1 className="mt-3 text-xl font-bold">{data.title}</h1>
                <p className="mt-3 whitespace-pre-wrap text-gray-700">{data.body}</p>
            </div>
        </div>
    );
}