"use server";

import { createClient } from "@/lib/supabase/server";
import { findAnswer } from "@/lib/coach-knowledge";

const SYSTEM_PROMPT = `Tu es le Coach de CanaEzer, un site de rencontre pour chrétiens qui cherchent une relation sérieuse en vue du mariage.
Réponds en français, en 2 à 4 phrases maximum, avec bienveillance et dans un esprit chrétien.
Tu réponds uniquement à des questions sur : l'utilisation du site, les relations, le mariage, la foi et la sécurité en ligne.
Si la question sort de ce sujet, dis-le poliment et invite à utiliser Aide & FAQ.
Ne donne jamais de conseil médical, juridique ou financier précis.
Ne prétends jamais être humain, et ne dis jamais que tu peux agir à la place de la personne (envoyer un message, modifier son profil...).`;

export async function askCoach(question: string): Promise<{ answer: string; source: "ai" | "local" }> {
    const q = question.trim().slice(0, 500);
    if (!q) return { answer: findAnswer(""), source: "local" };

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { answer: findAnswer(q), source: "local" };

    const { data: allowed } = await supabase.rpc("use_coach_quota");
    if (!allowed) {
        return { answer: findAnswer(q), source: "local" };
    }

    try {
        const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
                    contents: [{ role: "user", parts: [{ text: q }] }],
                    generationConfig: { maxOutputTokens: 200, temperature: 0.6 },
                }),
            }
        );

        if (!res.ok) {
            console.error("Gemini :", res.status, await res.text().catch(() => ""));
            return { answer: findAnswer(q), source: "local" };
        }

        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        return text ? { answer: text, source: "ai" } : { answer: findAnswer(q), source: "local" };
    } catch (e) {
        console.error("Gemini (réseau) :", e);
        return { answer: findAnswer(q), source: "local" };
    }
}