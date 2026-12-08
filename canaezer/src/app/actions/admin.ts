"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { REJECT_REASONS } from "@/lib/moderation";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireUser() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");
    return supabase;
}

export async function reviewPhoto(formData: FormData) {
    const id = String(formData.get("photo_id") ?? "");
    const decision = String(formData.get("decision") ?? "");
    const reason = String(formData.get("reason") ?? "");
    if (!UUID.test(id) || (decision !== "approve" && decision !== "reject")) return;

    const supabase = await requireUser();
    const safeReason = (REJECT_REASONS as readonly string[]).includes(reason)
        ? reason
        : "Autre raison";

    await supabase.rpc("admin_review_photo", {
        p_photo: id,
        p_approve: decision === "approve",
        p_reason: decision === "reject" ? safeReason : null,
    });

    revalidatePath("/", "layout");
}

export async function resolveReport(formData: FormData) {
    const id = String(formData.get("report_id") ?? "");
    const decision = String(formData.get("decision") ?? "");
    if (!UUID.test(id) || (decision !== "suspend" && decision !== "dismiss")) return;

    const supabase = await requireUser();
    await supabase.rpc("admin_resolve_report", {
        p_report: id,
        p_suspend: decision === "suspend",
    });

    revalidatePath("/", "layout");
}

export async function reactivateUser(formData: FormData) {
    const id = String(formData.get("user_id") ?? "");
    if (!UUID.test(id)) return;

    const supabase = await requireUser();
    await supabase.rpc("admin_set_suspended", { p_user: id, p_value: false });

    revalidatePath("/", "layout");
}