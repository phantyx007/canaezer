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

    const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, onboarding_completed")
        .eq("id", user.id)
        .single();

    if (!profile) redirect("/connexion");
    if (!profile.onboarding_completed) redirect("/onboarding");

    return (
        <div className="min-h-screen bg-slate-50 text-gray-900">
            <NavBar firstName={profile.first_name ?? ""} />
            <div className="mx-auto max-w-5xl px-4 pb-24 pt-6 md:pb-10">{children}</div>
        </div>
    );
}