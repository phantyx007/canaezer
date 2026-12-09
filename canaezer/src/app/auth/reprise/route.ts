import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Inscription abandonnée : on repart à zéro et on déconnecte
export async function GET(request: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
        await supabase
            .from("profiles")
            .update({ onboarding_step: 1 })
            .eq("id", user.id)
            .eq("onboarding_completed", false);
        await supabase.auth.signOut();
    }

    return NextResponse.redirect(new URL("/connexion", request.url));
}