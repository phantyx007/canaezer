"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Vérifie régulièrement, en arrière-plan, si des messages, demandes ou
// notifications sont arrivés, et met à jour l'affichage sans recharger la page.
export default function LiveSync() {
    const router = useRouter();

    useEffect(() => {
        const supabase = createClient();
        let cancelled = false;
        let first = true;
        let previous = "";

        async function check() {
            const [{ data: counts }, { data: notifCount }] = await Promise.all([
                supabase.rpc("unread_counts"),
                supabase.rpc("unread_notifications_count"),
            ]);
            if (cancelled) return;

            const snapshot = JSON.stringify({
                counts: Array.isArray(counts) ? counts[0] : null,
                notifCount,
            });

            if (first) {
                previous = snapshot;
                first = false;
                return;
            }
            if (snapshot !== previous) {
                previous = snapshot;
                router.refresh();
            }
        }

        check();
        const interval = setInterval(check, 15000);

        const onVisible = () => {
            if (document.visibilityState === "visible") check();
        };
        document.addEventListener("visibilitychange", onVisible);
        window.addEventListener("focus", check);

        return () => {
            cancelled = true;
            clearInterval(interval);
            document.removeEventListener("visibilitychange", onVisible);
            window.removeEventListener("focus", check);
        };
    }, [router]);

    return null;
}