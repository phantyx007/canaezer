import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/actions/auth";

export default async function TableauDeBordPage() {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) redirect("/connexion");

    const { data: profile, error } = await supabase
        .from("profiles")
        .select("onboarding_completed, onboarding_step")
        .eq("id", user.id)
        .single();

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-emerald-50 p-6 text-gray-900">
            <h1 className="text-3xl font-bold text-emerald-800">Tableau de bord</h1>
            <p>Connecté en tant que : {user.email}</p>
            <p>
                Profil en base :{" "}
                {error
                    ? "erreur : " + error.message
                    : `trouvé (étape ${profile?.onboarding_step}/8, parcours ${profile?.onboarding_completed ? "terminé" : "à faire"
                    })`}
            </p>
            <form action={signOut}>
                <button className="rounded-lg bg-gray-800 px-5 py-2 text-white hover:bg-gray-900">
                    Se déconnecter
                </button>
            </form>
        </main>
    );
}