"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; success?: string };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function signUp(
    _prev: FormState,
    formData: FormData
): Promise<FormState> {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const accepted = formData.get("terms") === "on";

    if (!EMAIL_REGEX.test(email)) return { error: "Adresse email invalide." };
    if (password.length < 8)
        return { error: "Le mot de passe doit contenir au moins 8 caractères." };
    if (!accepted)
        return { error: "Tu dois accepter l'engagement pour continuer." };

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) {
        return { error: "Inscription impossible. Réessaie dans un instant." };
    }

    if (data.session) redirect("/tableau-de-bord");

    return {
        success:
            "Compte créé. Vérifie ta boîte mail (et tes spams) pour confirmer ton adresse.",
    };
}

export async function signIn(
    _prev: FormState,
    formData: FormData
): Promise<FormState> {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");

    if (!EMAIL_REGEX.test(email) || !password)
        return { error: "Renseigne ton email et ton mot de passe." };

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
        if (error.code === "email_not_confirmed")
            return { error: "Confirme d'abord ton email grâce au lien reçu." };
        return { error: "Email ou mot de passe incorrect." };
    }

    redirect("/tableau-de-bord");
}

export async function signOut() {
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/connexion");
}