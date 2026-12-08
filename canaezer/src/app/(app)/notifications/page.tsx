import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

type Notif = {
    id: string;
    kind: "favorite" | "request" | "accepted";
    actor_id: string;
    actor_name: string;
    created_at: string;
    is_read: boolean;
};

const TEXTS = {
    favorite: { icon: "⭐", text: "t'a ajouté en favori" },
    request: { icon: "💌", text: "t'a envoyé une demande" },
    accepted: { icon: "✅", text: "a accepté ta demande" },
};

export default async function NotificationsPage() {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("my_notifications");
    if (error) console.error("Notifications :", error.message);
    const list = (data ?? []) as Notif[];

    // Après la lecture, on marque tout comme lu
    await supabase.rpc("read_notifications");

    const href = (n: Notif) =>
        n.kind === "request" ? "/demandes"
            : n.kind === "accepted" ? "/messages"
                : "/favoris?onglet=qui-m-aime";

    return (
        <div>
            <h1 className="text-2xl font-bold">Notifications</h1>

            {list.length === 0 ? (
                <p className="mt-6 rounded-2xl bg-white p-10 text-center text-gray-600 ring-1 ring-gray-200">
                    Aucune notification pour le moment.
                </p>
            ) : (
                <ul className="mt-4 space-y-2">
                    {list.map((n) => (
                        <li key={n.id}>
                            <Link
                                href={href(n)}
                                className={`flex items-center gap-3 rounded-2xl p-4 ring-1 ring-gray-200 ${n.is_read ? "bg-white" : "bg-emerald-50"}`}
                            >
                                <span className="text-2xl">{TEXTS[n.kind].icon}</span>
                                <span>
                                    <strong>{n.actor_name}</strong> {TEXTS[n.kind].text}
                                    <span className="block text-xs text-gray-500">
                                        {new Date(n.created_at).toLocaleDateString("fr-FR")}
                                    </span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}