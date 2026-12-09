import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { OB_COOKIE, OB_OPTIONS } from "@/lib/ob-cookie";

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url);
    const token_hash = searchParams.get("token_hash");
    const type = searchParams.get("type") as EmailOtpType | null;
    const code = searchParams.get("code");

    // On n'accepte que les chemins internes du site
    const nextParam = searchParams.get("next") ?? "";
    const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/tableau-de-bord";

    const supabase = await createClient();

    // Lien standard de Supabase (modèle par défaut)
    if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            (await cookies()).set(OB_COOKIE, "1", OB_OPTIONS);
            return NextResponse.redirect(`${origin}${next}`);
        }
    }

    // Lien personnalisé (modèles d'e-mail modifiés)
    if (token_hash && type) {
        const { error } = await supabase.auth.verifyOtp({ type, token_hash });
        if (!error) {
            (await cookies()).set(OB_COOKIE, "1", OB_OPTIONS);
            const target = type === "recovery" ? "/reinitialiser" : next;
            return NextResponse.redirect(`${origin}${target}`);
        }
    }

    return NextResponse.redirect(`${origin}/connexion?erreur=lien`);
}