import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Wizard, { type InitialData } from "./wizard";
import { cookies } from "next/headers";
import { OB_COOKIE } from "@/lib/ob-cookie";

export default async function OnboardingPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const { data: p } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

    if (!p) redirect("/connexion");
    if (p.onboarding_completed) redirect("/tableau-de-bord");
    // Inscription reprise après fermeture du navigateur : on annule
    if (!(await cookies()).has(OB_COOKIE)) redirect("/auth/reprise");

    const [year = "", month = "", day = ""] = (p.birth_date ?? "").split("-");

    const initial: InitialData = {
        first_name: p.first_name ?? "",
        discovery_source: p.discovery_source ?? "",
        gender: p.gender ?? "",
        birth_day: day ? String(Number(day)) : "",
        birth_month: month ? String(Number(month)) : "",
        birth_year: year,
        marital_status: p.marital_status ?? "",
        wants_children: p.wants_children ?? "",
        profession: p.profession ?? "",
        education: p.education ?? "",
        height_cm: p.height_cm ? String(p.height_cm) : "",
        residence_type: p.residence_type ?? "",
        country: p.country ?? "",
        region: p.region ?? "",
        origin_country: p.origin_country ?? "",
        confession: p.confession ?? "",
        practice_frequency: p.practice_frequency ?? "",
        marriage_values: p.marriage_values ?? [],
        seeking_traits: p.seeking_traits ?? [],
        blur_photos: p.blur_photos ?? false,
        step: p.onboarding_step ?? 1,
    };

    // Photos déjà envoyées (avec des liens temporaires pour les afficher)
    const { data: rows } = await supabase
        .from("profile_photos")
        .select("position, storage_path")
        .eq("user_id", user.id)
        .order("position");

    let photos: { position: number; url: string }[] = [];
    if (rows && rows.length > 0) {
        const { data: signed } = await supabase.storage
            .from("profile-photos")
            .createSignedUrls(rows.map((r) => r.storage_path), 3600);
        photos = rows.flatMap((r, i) => {
            const url = signed?.[i]?.signedUrl;
            return url ? [{ position: r.position as number, url }] : [];
        });
    }

    return <Wizard userId={user.id} initial={initial} photos={photos} />;
}