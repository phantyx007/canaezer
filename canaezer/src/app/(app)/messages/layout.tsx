import { createClient } from "@/lib/supabase/server";
import { signedPhotoUrls } from "@/lib/photos";
import MessagesShell, { type ConvItem } from "@/components/messages-shell";

type Row = {
    request_id: string;
    first_name: string;
    age_years: number;
    verified: boolean;
    photo_path: string | null;
    last_body: string | null;
    last_at: string | null;
    last_from_me: boolean | null;
    unread_count: number;
};

export default async function MessagesLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("my_conversations");
    const rows = (data ?? []) as Row[];
    const urls = await signedPhotoUrls(supabase, rows.map((r) => r.photo_path));

    const convs: ConvItem[] = rows.map((r) => ({
        request_id: r.request_id,
        first_name: r.first_name,
        age_years: r.age_years,
        verified: r.verified,
        url: r.photo_path ? urls.get(r.photo_path) ?? null : null,
        last_body: r.last_body,
        last_at: r.last_at,
        last_from_me: r.last_from_me,
        unread_count: r.unread_count,
    }));

    return <MessagesShell convs={convs}>{children}</MessagesShell>;
}