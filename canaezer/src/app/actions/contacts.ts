"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type RequestResult = { ok: boolean; message: string };

const MESSAGES: Record<string, string> = {
    ok: "Demande envoyée 🙏 Tu seras prévenu(e) dès qu'elle sera acceptée.",
    quota: "Tu as utilisé toutes tes demandes du jour. Reviens demain, ou passe Premium pour en envoyer sans limite.",
    exists: "Une demande existe déjà avec cette personne.",
    incoming: "Cette personne t'a déjà écrit. Réponds à sa demande dans l'onglet Demandes.",
    connected: "Vous êtes déjà en contact. Retrouve la conversation dans Messages.",
    no_photo: "Ajoute une photo et attends sa validation avant d'envoyer des demandes.",
    forbidden: "Impossible d'envoyer une demande à ce profil.",
    invalid: "Message trop long (300 caractères maximum).",
};

export async function sendRequest(
    targetId: string,
    intro: string
): Promise<RequestResult> {
    if (!UUID.test(targetId)) return { ok: false, message: MESSAGES.forbidden };

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const { data, error } = await supabase.rpc("send_contact_request", {
        p_target: targetId,
        p_message: intro.slice(0, 300),
    });

    if (error) return { ok: false, message: "Une erreur est survenue. Réessaie." };

    const code = typeof data === "string" ? data : "forbidden";
    if (code === "ok") {
        revalidatePath("/", "layout");
    }
    return { ok: code === "ok", message: MESSAGES[code] ?? MESSAGES.forbidden };
}

export async function respondRequest(formData: FormData) {
    const id = String(formData.get("request_id") ?? "");
    const decision = String(formData.get("decision") ?? "");

    if (!UUID.test(id) || (decision !== "accept" && decision !== "decline")) {
        redirect("/demandes");
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const { data, error } = await supabase.rpc("respond_contact_request", {
        p_request: id,
        p_accept: decision === "accept",
    });

    revalidatePath("/", "layout");

    if (!error && data === "ok" && decision === "accept") {
        redirect(`/messages/${id}`);
    }
    redirect("/demandes");
}