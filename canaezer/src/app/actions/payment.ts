"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

const SASPAY_API = "https://api.saspay.me/api/v1";

export async function startPayment(formData: FormData) {
    const planCode = String(formData.get("plan") ?? "");
    if (!planCode) redirect("/premium?erreur=plan");

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");

    const { data: started, error: startError } = await supabase.rpc("start_payment", {
        p_plan_code: planCode,
    });
    const row = Array.isArray(started) ? started[0] : null;
    if (startError || !row) redirect("/premium?erreur=plan");

    const { data: profile } = await supabase
        .from("profiles").select("first_name").eq("id", user.id).single();

    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
    const origin = process.env.APP_URL || `${proto}://${host}`;

    let response: Response;
    try {
        response = await fetch(`${SASPAY_API}/checkout-sessions/`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.SASPAY_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                amount: row.amount.toFixed(2),
                currency: "XOF",
                description: `CanaEzer Premium — ${planCode}`,
                customer_email: user.email,
                customer_name: profile?.first_name || "Membre CanaEzer",
                return_url: `${origin}/premium/merci?ref=${row.reference}`,
                metadata: { reference: row.reference },
            }),
        });
    } catch (e) {
        console.error("SasPay (réseau) :", e);
        redirect("/premium?erreur=paiement");
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.data?.checkout_url) {
        console.error("SasPay (réponse) :", response.status, payload);
        redirect("/premium?erreur=paiement");
    }

    await supabase.rpc("attach_provider_id", {
        p_reference: row.reference,
        p_provider_id: payload.data.id,
    });

    redirect(payload.data.checkout_url);
}