"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; success?: string };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signUpError(code: string | undefined, status: number | undefined, message: string) {
    switch (code) {
        case "over_email_send_rate_limit":
        case "over_request_rate_limit":
            return "Trop de tentatives pour le moment. Patiente environ une heure, puis réessaie.";
        case "user_already_exists":
        case "email_exists":
            return "Un compte existe déjà avec cette adresse. Essaie de te connecter.";
        case "weak_password":
            return "Mot de passe trop faible. Utilise au moins 8 caractères, avec des lettres et des chiffres.";
        case "signup_disabled":
            return "Les inscriptions sont désactivées pour le moment.";
        case "email_address_invalid":
            return "Cette adresse email n'est pas acceptée. Utilise une autre adresse.";
        case "validation_failed":
            return "Adresse email ou mot de passe invalide.";
        default: {
            const base = "Inscription impossible. Réessaie dans un instant.";
            // En développement, on affiche la cause technique pour t'aider à la corriger
            return process.env.NODE_ENV !== "production"
                ? `${base} [${code ?? "?"} / ${status ?? "?"} : ${message}]`
                : base;
        }
    }
}

export async function signUp(
    _prev: FormState,
    formData: FormData
): Promise<FormState> {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const acceptedTerms = formData.get("terms") === "on";
    const acceptedPrivacy = formData.get("privacy") === "on";

    if (!EMAIL_REGEX.test(email)) return { error: "Adresse email invalide." };
    if (password.length < 8)
        return { error: "Le mot de passe doit contenir au moins 8 caractères." };
    if (!acceptedTerms)
        return { error: "Tu dois lire et accepter les conditions d'utilisation pour continuer." };
    if (!acceptedPrivacy)
        return { error: "Tu dois accepter la politique de confidentialité pour continuer." };

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) {
        return { error: signUpError(error.code, error.status, error.message) };
    }

    if (data.session) redirect("/onboarding");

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

export async function requestPasswordReset(
    _prev: FormState,
    formData: FormData
): Promise<FormState> {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) return { error: "Adresse email invalide." };

    const supabase = await createClient();
    const origin = (await headers()).get("origin") ?? "";
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/auth/confirm?next=/reinitialiser`,
    });

    if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
        return { error: "Trop de demandes. Patiente un peu, puis réessaie." };
    }

    // Même réponse que le compte existe ou non, pour ne pas révéler qui est inscrit
    return {
        success: "Si un compte existe avec cette adresse, un lien de réinitialisation vient d'être envoyé. Pense à vérifier tes spams.",
    };
}

export async function updatePassword(
    _prev: FormState,
    formData: FormData
): Promise<FormState> {
    const password = String(formData.get("password") ?? "");
    const confirm = String(formData.get("confirm") ?? "");

    if (password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères." };
    if (password !== confirm) return { error: "Les deux mots de passe ne sont pas identiques." };

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: "Ce lien a expiré. Demande un nouveau lien." };

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
        return {
            error:
                error.code === "same_password"
                    ? "Choisis un mot de passe différent de l'ancien."
                    : "Impossible de changer le mot de passe. Réessaie.",
        };
    }

    redirect("/tableau-de-bord");
}