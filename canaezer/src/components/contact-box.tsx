"use client";

import { useState, useTransition } from "react";
import { sendRequest } from "@/app/actions/contacts";

export default function ContactBox({
    targetId,
    firstName,
    remaining,
}: {
    targetId: string;
    firstName: string;
    remaining: number | null; // null = illimité
}) {
    const [intro, setIntro] = useState("");
    const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
    const [pending, start] = useTransition();

    if (result?.ok) {
        return (
            <div className="mt-6 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
                {result.message}
            </div>
        );
    }

    if (remaining === 0) {
        return (
            <div className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
                Tu as utilisé toutes tes demandes du jour. Reviens demain, ou passe Premium pour en envoyer sans limite.
            </div>
        );
    }

    function submit() {
        setResult(null);
        start(async () => {
            setResult(await sendRequest(targetId, intro));
        });
    }

    return (
        <div className="mt-6 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
            <h3 className="font-semibold">Entrer en contact avec {firstName}</h3>
            <p className="mt-1 text-xs text-gray-500">
                Un petit mot sincère augmente beaucoup tes chances d&apos;obtenir une réponse.
            </p>
            <textarea
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                maxLength={300}
                rows={3}
                placeholder="Présente-toi en quelques mots (facultatif)"
                className="mt-3 w-full rounded-xl border border-gray-300 bg-white p-3 text-sm text-gray-900 focus:border-emerald-600 focus:outline-none"
            />
            <div className="mt-1 text-right text-xs text-gray-400">{intro.length}/300</div>

            {result && !result.ok && (
                <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">{result.message}</p>
            )}

            <button
                type="button"
                onClick={submit}
                disabled={pending}
                className="mt-3 w-full rounded-xl bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
                {pending ? "Envoi..." : "Envoyer ma demande"}
            </button>
            <p className="mt-2 text-center text-xs text-gray-500">
                {remaining === null
                    ? "Demandes illimitées (Premium)"
                    : `Il te reste ${remaining} demande${remaining > 1 ? "s" : ""} aujourd'hui`}
            </p>
        </div>
    );
}