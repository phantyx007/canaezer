import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import { CHAT_PAGE } from "@/lib/chat";
import Avatar from "@/components/avatar";
import Chat, { type Msg } from "@/components/chat";
import ReportBlock from "@/components/report-block";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Header = {
    other_id: string;
    first_name: string;
    age_years: number;
    verified: boolean;
    blur_photos: boolean;
    photo_path: string | null;
};

export default async function ConversationPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    if (!UUID.test(id)) notFound();

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const [{ data: conv }, { data: rows, error: loadError }] = await Promise.all([
        supabase.rpc("get_conversation", { p_request: id }),
        supabase
            .from("messages")
            .select("id, sender_id, body, created_at, read_at")
            .eq("request_id", id)
            .order("created_at", { ascending: false })
            .limit(CHAT_PAGE + 1),
    ]);

    const other = (Array.isArray(conv) ? conv[0] : null) as Header | null;
    if (!other) notFound();

    const all = (rows ?? []) as Msg[];
    const initial = all.slice(0, CHAT_PAGE).reverse();
    const urls = await signedPhotoUrls(supabase, [other.photo_path]);
    const url = other.photo_path ? urls.get(other.photo_path) : undefined;

    return (
        <div className="flex h-[calc(100dvh-11rem)] flex-col md:h-[calc(100dvh-8rem)]">
            <div className="shrink-0 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-gray-200">
                <div className="flex items-center gap-3">
                    <Link
                        href="/messages"
                        aria-label="Retour aux discussions"
                        className="rounded-lg px-2 py-1 text-xl text-emerald-700 hover:bg-gray-100 md:hidden"
                    >
                        ←
                    </Link>
                    <Avatar url={url} name={other.first_name} className="h-11 w-11" />
                    <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">
                            {other.first_name}, {other.age_years}
                            {other.verified && <span className="ml-1 text-emerald-600">✓</span>}
                        </p>
                    </div>
                    <Link
                        href={`/decouvrir/${other.other_id}`}
                        className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200"
                    >
                        Voir le profil
                    </Link>
                </div>

                <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-gray-500">⋯ Signaler ou bloquer</summary>
                    <ReportBlock targetId={other.other_id} firstName={other.first_name} />
                </details>
            </div>

            {loadError && (
                <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                    Impossible de charger l&apos;historique de la conversation. Recharge la page.
                    <span className="mt-1 block text-xs text-red-500">{loadError.message}</span>
                </p>
            )}

            <Chat
                key={id}
                requestId={id}
                userId={user.id}
                otherName={other.first_name}
                initialMessages={initial}
                initialHasMore={all.length > CHAT_PAGE}
            />
        </div>
    );
}