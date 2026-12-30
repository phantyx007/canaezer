import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NavBar from "@/components/nav-bar";
import Coach from "@/components/coach";
import LiveSync from "@/components/live-sync";

export default async function AppLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const [{ data: profile }, { data: counts }, { data: notifs }, { data: q }] = await Promise.all([
        supabase
            .from("profiles")
            .select("first_name, onboarding_completed, suspended, is_admin")
            .eq("id", user.id)
            .single(),
        supabase.rpc("unread_counts"),
        supabase.rpc("my_notifications"),
        supabase.rpc("quota_status"),
    ]);

    if (!profile) redirect("/connexion");
    if (profile.suspended) redirect("/suspendu");
    if (!profile.onboarding_completed) redirect("/onboarding");

    const c = Array.isArray(counts) ? counts[0] : null;
    const unreadNotifications = ((notifs ?? []) as { is_read: boolean }[])
        .filter((n) => !n.is_read).length;

    const quota = Array.isArray(q) ? q[0] : null;
    const quotaLimit: number = quota?.daily_limit ?? 5;
    const quotaLeft = quotaLimit === -1 ? null : Math.max(quotaLimit - (quota?.used_today ?? 0), 0);

    let adminTodo = 0;
    if (profile.is_admin) {
        const { data: a } = await supabase.rpc("admin_counts");
        const row = Array.isArray(a) ? a[0] : null;
        adminTodo = (row?.pending_photos ?? 0) + (row?.open_reports ?? 0);
    }

    return (
        <div className="min-h-screen bg-slate-50 text-gray-900">
            <NavBar
                firstName={profile.first_name ?? ""}
                pendingRequests={c?.pending_requests ?? 0}
                unreadMessages={c?.unread_messages ?? 0}
                unreadNotifications={unreadNotifications}
                isAdmin={!!profile.is_admin}
                adminTodo={adminTodo}
                quotaLeft={quotaLeft}
                quotaLimit={quotaLimit === -1 ? 5 : quotaLimit}
                isPremium={quotaLimit === -1}
            />
            <div className="mx-auto max-w-5xl px-4 pb-24 pt-6 lg:pb-10">{children}</div>
            <LiveSync />
            <Coach />
        </div>
    );
}