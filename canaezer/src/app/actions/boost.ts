"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function startBoost() {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("start_boost");
    if (error) console.error("Boost :", error.message);
    redirect(`/boost?r=${error ? "error" : data}`);
}