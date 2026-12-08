"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function updateBio(formData: FormData) {
    const bio = String(formData.get("bio") ?? "").trim().slice(0, 1000);

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    if (bio.length < 20) redirect("/mon-profil?erreur=bio");

    const { error } = await supabase
        .from("profiles")
        .update({ bio })
        .eq("id", user.id);

    if (error) redirect("/mon-profil?erreur=bio");

    revalidatePath("/mon-profil");
    redirect("/mon-profil?ok=bio");
}