"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function toggleFavorite(formData: FormData) {
    const targetId = String(formData.get("targetId"));
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const { error } = formData.get("favorite") === "true"
        ? await supabase.from("favorites").delete().eq("user_id", user.id).eq("target_id", targetId)
        : await supabase.from("favorites").insert({ user_id: user.id, target_id: targetId });
    if (error) console.error("Favori :", error.message);

    revalidatePath(`/decouvrir/${targetId}`);
    revalidatePath("/favoris");
}