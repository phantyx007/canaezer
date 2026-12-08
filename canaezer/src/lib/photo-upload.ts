import { createClient } from "@/lib/supabase/client";

type Supa = ReturnType<typeof createClient>;

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("encodage"))),
            "image/webp",
            quality
        )
    );
}

async function prepare(file: File): Promise<{ full: Blob; blurred: Blob }> {
    const bitmap = await createImageBitmap(file);

    // Version complète : 1080 px maximum
    const scale = Math.min(1, 1080 / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const full = document.createElement("canvas");
    full.width = w;
    full.height = h;
    full.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);

    // Version floutée : réduite à 12 px de large, puis agrandie en douceur
    const tinyW = 12;
    const tinyH = Math.max(1, Math.round((tinyW * h) / w));
    const tiny = document.createElement("canvas");
    tiny.width = tinyW;
    tiny.height = tinyH;
    const tctx = tiny.getContext("2d")!;
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = "high";
    tctx.drawImage(full, 0, 0, tinyW, tinyH);

    const soft = document.createElement("canvas");
    soft.width = 240;
    soft.height = Math.max(1, Math.round((240 * h) / w));
    const sctx = soft.getContext("2d")!;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(tiny, 0, 0, soft.width, soft.height);

    bitmap.close();

    return {
        full: await canvasToBlob(full, 0.82),
        blurred: await canvasToBlob(soft, 0.7),
    };
}

/** Envoie la photo et sa version floutée, puis l'enregistre « en attente de validation ». */
export async function uploadProfilePhoto(
    supabase: Supa,
    userId: string,
    position: number,
    file: File
): Promise<Blob> {
    const { full, blurred } = await prepare(file);
    const path = `${userId}/${position}.webp`;
    const blurPath = `${userId}/${position}_blur.webp`;

    const up = await supabase.storage
        .from("profile-photos")
        .upload(path, full, { upsert: true, contentType: full.type || "image/webp" });
    if (up.error) throw up.error;

    const upBlur = await supabase.storage
        .from("profile-photos")
        .upload(blurPath, blurred, { upsert: true, contentType: blurred.type || "image/webp" });
    if (upBlur.error) throw upBlur.error;

    await supabase.from("profile_photos").delete().eq("user_id", userId).eq("position", position);
    const ins = await supabase
        .from("profile_photos")
        .insert({ user_id: userId, storage_path: path, position, has_blur: true });
    if (ins.error) throw ins.error;

    return full;
}

export async function deleteProfilePhoto(supabase: Supa, userId: string, position: number) {
    await supabase.from("profile_photos").delete().eq("user_id", userId).eq("position", position);
    await supabase.storage
        .from("profile-photos")
        .remove([`${userId}/${position}.webp`, `${userId}/${position}_blur.webp`]);
}