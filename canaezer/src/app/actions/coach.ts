"use server";

import { createClient } from "@/lib/supabase/server";
import { findAnswer } from "@/lib/coach-knowledge";

const SYSTEM_PROMPT = `Tu es le Coach de CanaEzer, un site de rencontre pour chrétiens qui cherchent une relation sérieuse en vue du mariage.
Réponds toujours en français, avec bienveillance et dans un esprit chrétien.
Adapte la longueur de ta réponse à la question : une ou deux phrases pour un simple salut ou une question rapide,
jusqu'à une dizaine de phrases pour une question qui mérite vraiment d'être développée (par exemple sur la préparation au mariage ou un conseil de vie).
Reste toujours clair et concret, sans te répéter inutilement.
Pour les questions de fond, concentre-toi sur : l'utilisation du site, les relations, le mariage, la foi et la sécurité en ligne.
Si une question sort clairement de ces sujets (par exemple une question générale sans rapport), dis-le poliment en une phrase et invite à utiliser Aide & FAQ.
Ne donne jamais de conseil médical, juridique ou financier précis.
Ne prétends jamais être humain, et ne dis jamais que tu peux agir à la place de la personne (envoyer un message, modifier son profil...).
Réponds toujours par du texte, jamais par une réponse vide.`;

async function callGemini(q: string) {
    return fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
                contents: [{ role: "user", parts: [{ text: q }] }],
                generationConfig: { maxOutputTokens: 600, temperature: 0.6 },
            }),
        }
    );
}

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
        let res = await callGemini(q);

        // Service surchargé côté Google : on retente une fois après une courte pause
        if (res.status === 503 || res.status === 429) {
            await new Promise((r) => setTimeout(r, 1500));
            res = await callGemini(q);
        }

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