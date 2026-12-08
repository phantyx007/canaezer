import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import Avatar from "@/components/avatar";

type Conv = {
    request_id: string;
    other_id: string;
    first_name: string;
    age_years: number;
    verified: boolean;
    blur_photos: boolean;
    photo_path: string | null;
    last_body: string | null;
    last_at: string | null;
    last_from_me: boolean | null;
    unread_count: number;
};

export default async function MessagesPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const { data } = await supabase.rpc("my_conversations");
    const convs = (data ?? []) as Conv[];
    const urls = await signedPhotoUrls(supabase, convs.map((c) => c.photo_path));

    return (
        <div className="mx-auto max-w-2xl">
            <h1 className="text-2xl font-bold">Messages 💬</h1>

            {convs.length === 0 && (
                <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200">
                    <div className="text-4xl">💬</div>
                    <p className="mt-3 font-semibold">Pas encore de conversation</p>
                    <p className="mt-1 text-sm text-gray-600">
                        Dès qu&apos;une demande est acceptée, la conversation s&apos;ouvre ici.
                    </p>
                    <Link
                        href="/decouvrir"
                        className="mt-4 inline-block rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                        Découvrir des profils
                    </Link>
                </div>
            )}

            <ul className="mt-5 space-y-3">
                {convs.map((c) => {
                    const url = c.photo_path ? urls.get(c.photo_path) : undefined;
                    const date = c.last_at
                        ? new Date(c.last_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
                        : "";
                    const preview = c.last_body
                        ? `${c.last_from_me ? "Toi : " : ""}${c.last_body}`
                        : "Dis bonjour 👋";

                    return (
                        <li key={c.request_id}>
                            <Link
                                href={`/messages/${c.request_id}`}
                                className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 transition hover:shadow-md"
                            >
                                <Avatar url={url} name={c.first_name} />
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold">
                                        {c.first_name}, {c.age_years}
                                        {c.verified && <span className="ml-1 text-emerald-600">✓</span>}
                                    </p>
                                    <p
                                        className={`truncate text-sm ${c.unread_count > 0 ? "font-semibold text-gray-900" : "text-gray-600"
                                            }`}
                                    >
                                        {preview}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-gray-400">{date}</p>
                                    {c.unread_count > 0 && (
                                        <span className="mt-1 inline-block min-w-[20px] rounded-full bg-emerald-600 px-1.5 text-center text-xs font-bold text-white">
                                            {c.unread_count > 9 ? "9+" : c.unread_count}
                                        </span>
                                    )}
                                </div>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}