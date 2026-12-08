import { createClient } from "@/lib/supabase/server";

type Supa = Awaited<ReturnType<typeof createClient>>;

/** Crée en une seule requête les liens temporaires (1 h) d'une liste de photos. */
export async function signedPhotoUrls(
    supabase: Supa,
    paths: (string | null | undefined)[]
): Promise<Map<string, string>> {
    const unique = Array.from(new Set(paths.filter((p): p is string => !!p)));
    const urls = new Map<string, string>();
    if (unique.length === 0) return urls;

    const { data } = await supabase.storage
        .from("profile-photos")
        .createSignedUrls(unique, 3600);

    data?.forEach((item) => {
        if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
    });
    return urls;
}