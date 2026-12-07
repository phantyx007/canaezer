import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/actions/auth";

export default async function TableauDeBordPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) redirect("/connexion");

    const { data: profile, error } = await supabase
        .from("profiles")
        .select("first_name, bio, onboarding_completed")
        .eq("id", user.id)
        .single();

    if (profile && !profile.onboarding_completed) redirect("/onboarding");

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-emerald-50 p-6 text-gray-900">
            <h1 className="text-3xl font-bold text-emerald-800">
                Bienvenue{profile?.first_name ? `, ${profile.first_name}` : ""} 🙏
            </h1>
            <p>Connecté en tant que : {user.email}</p>
            {error && <p className="text-red-700">Erreur : {error.message}</p>}
            {profile?.bio && (
                <div className="max-w-xl rounded-2xl bg-white p-5 shadow">
                    <p className="mb-2 text-sm font-semibold text-emerald-700">Ta bio générée :</p>
                    <p className="text-sm leading-relaxed">{profile.bio}</p>
                </div>
            )}
            <form action={signOut}>
                <button className="rounded-lg bg-gray-800 px-5 py-2 text-white hover:bg-gray-900">
                    Se déconnecter
                </button>
            </form>
        </main>
    );
}