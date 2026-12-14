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

// Permet à SasPay de vérifier que l'adresse répond, avant de créer le webhook
export async function GET() {
    return NextResponse.json({ status: "ok" });
}

export async function POST(request: NextRequest) {
    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature") ?? "";
    const timestamp = request.headers.get("x-webhook-timestamp") ?? "";
    const secret = process.env.SASPAY_WEBHOOK_SECRET ?? "";

    if (!secret || !isValidSignature(rawBody, signature, timestamp, secret)) {
        return NextResponse.json({ error: "signature invalide" }, { status: 401 });
    }

    let payload: { event?: string; data?: { id?: string } };
    try {
        payload = JSON.parse(rawBody);
    } catch {
        return NextResponse.json({ error: "corps invalide" }, { status: 400 });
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