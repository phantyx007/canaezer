import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
const SASPAY_API = "https://api.saspay.me/api/v1";

function isValidSignature(rawBody: string, signature: string, timestamp: string, secret: string) {
    const age = Math.abs(Date.now() / 1000 - Number(timestamp));
    if (!Number.isFinite(age) || age > 300) return false;

    const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature, "utf8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Vérification de disponibilité par SasPay avant la création du webhook
export async function GET() {
    return NextResponse.json({ status: "ok" });
}

export async function POST(request: NextRequest) {
    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature") ?? "";
    const timestamp = request.headers.get("x-webhook-timestamp") ?? "";
    const secret = process.env.SASPAY_WEBHOOK_SECRET ?? "";

    // On répond toujours 200 : SasPay considère ainsi l'adresse comme "en ligne"
    // et ne désactive jamais le webhook après un test. Le traitement réel
    // n'a lieu que si la signature est valide.
    if (!secret || !isValidSignature(rawBody, signature, timestamp, secret)) {
        console.error("Webhook SasPay : signature absente ou invalide");
        return NextResponse.json({ status: "ignored" });
    }

    let payload: { event?: string; data?: { id?: string } };
    try {
        payload = JSON.parse(rawBody);
    } catch {
        return NextResponse.json({ status: "ignored" });
    }

    if (payload.event !== "transaction.success" || !payload.data?.id) {
        return NextResponse.json({ received: true });
    }

    try {
        const verifyRes = await fetch(`${SASPAY_API}/payments/${payload.data.id}/verify/`, {
            headers: { Authorization: `Bearer ${process.env.SASPAY_API_KEY}` },
        });
        const verify = await verifyRes.json().catch(() => null);

        if (verifyRes.ok && verify?.data?.status === "SUCCESS") {
            const supabase = createServiceClient();
            await supabase.rpc("activate_payment", { p_provider_id: payload.data.id });
        }
    } catch (e) {
        console.error("Webhook SasPay :", e);
    }

    return NextResponse.json({ received: true });
}