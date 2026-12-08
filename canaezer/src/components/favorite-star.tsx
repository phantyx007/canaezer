"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function FavoriteStar({ targetId }: { targetId: string }) {
    const [fav, setFav] = useState(false);

    useEffect(() => {
        createClient()
            .from("favorites").select("target_id").eq("target_id", targetId).maybeSingle()
            .then(({ data }) => setFav(!!data));
    }, [targetId]);

    async function toggle() {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { error } = fav
            ? await supabase.from("favorites").delete().eq("user_id", user.id).eq("target_id", targetId)
            : await supabase.from("favorites").insert({ user_id: user.id, target_id: targetId });
        if (!error) setFav(!fav);
    }

    return (
        <button
            onClick={toggle}
            aria-label={fav ? "Retirer des favoris" : "Ajouter aux favoris"}
            className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow"
        >
            <Star size={18} className={fav ? "fill-amber-400 text-amber-500" : "text-gray-400"} />
        </button>
    );
}