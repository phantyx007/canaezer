import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NavBar from "@/components/nav-bar";

export default async function AppLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const [{ data: profile }, { data: counts }] = await Promise.all([
        supabase
            .from("profiles")
            .select("first_name, onboarding_completed, suspended, is_admin")
            .eq("id", user.id)
            .single(),
        supabase.rpc("unread_counts"),
    ]);

    if (!profile) redirect("/connexion");
    if (profile.suspended) redirect("/suspendu");
    if (!profile.onboarding_completed) redirect("/onboarding");

    const c = Array.isArray(counts) ? counts[0] : null;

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
                isAdmin={!!profile.is_admin}
                adminTodo={adminTodo}
            />
            <div className="mx-auto max-w-5xl px-4 pb-24 pt-6 md:pb-10">{children}</div>
        </div>
    );
}