"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function setPaused(formData: FormData) {
    const paused = formData.get("paused") === "true";

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    await supabase.from("profiles").update({ paused }).eq("id", user.id);
    revalidatePath("/", "layout");
}