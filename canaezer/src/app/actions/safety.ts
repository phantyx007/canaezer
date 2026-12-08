"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { REPORT_REASONS } from "@/lib/moderation";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SafetyResult = { ok: boolean; message: string };

export async function blockUser(targetId: string): Promise<SafetyResult> {
    if (!UUID.test(targetId)) return { ok: false, message: "Profil invalide." };

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");
    if (user.id === targetId) return { ok: false, message: "Action impossible." };

    const { error } = await supabase
        .from("blocks")
        .insert({ blocker_id: user.id, blocked_id: targetId });

    // 23505 = déjà bloqué : ce n'est pas une erreur
    if (error && error.code !== "23505") {
        return { ok: false, message: "Blocage impossible. Réessaie." };
    }

    revalidatePath("/", "layout");
    redirect("/decouvrir");
}

export async function reportUser(
    targetId: string,
    reason: string,
    details: string
): Promise<SafetyResult> {
    if (!UUID.test(targetId)) return { ok: false, message: "Profil invalide." };
    if (!REPORT_REASONS.some((r) => r.value === reason)) {
        return { ok: false, message: "Choisis un motif." };
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");
    if (user.id === targetId) return { ok: false, message: "Action impossible." };

    const { error } = await supabase.from("reports").insert({
        reporter_id: user.id,
        reported_id: targetId,
        reason,
        details: details.trim().slice(0, 1000) || null,
    });

    if (error) {
        if (error.code === "23505") {
            return { ok: true, message: "Tu as déjà signalé ce profil, notre équipe l'examine." };
        }
        return { ok: false, message: "Signalement impossible. Réessaie." };
    }

    return { ok: true, message: "Merci. Ton signalement a été transmis à notre équipe." };
}

export async function unblockUser(formData: FormData) {
    const id = String(formData.get("user_id") ?? "");
    if (!UUID.test(id)) return;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    await supabase.from("blocks").delete().eq("blocker_id", user.id).eq("blocked_id", id);
    revalidatePath("/", "layout");
}

export async function setBlur(formData: FormData) {
    const blur = formData.get("blur") === "on";

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    await supabase.from("profiles").update({ blur_photos: blur }).eq("id", user.id);
    revalidatePath("/", "layout");
    redirect("/parametres?ok=1");
}