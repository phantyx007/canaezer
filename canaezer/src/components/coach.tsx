"use client";

import { usePathname } from "next/navigation";

const TIPS = [
    {
        q: "Comment améliorer mon profil ?",
        a: "Ajoute une photo récente et nette, puis écris une bio sincère : ta foi, ton quotidien et ce que tu attends du mariage.",
    },
    {
        q: "Comment faire le premier pas ?",
        a: "Écris un message court et respectueux. Parle d'un point précis de son profil et pose une question ouverte.",
    },
    {
        q: "Ma demande reste sans réponse",
        a: "Ce n'est pas un jugement sur ta valeur. Respecte son silence, n'insiste pas et continue avec confiance.",
    },
    {
        q: "Comment rester en sécurité ?",
        a: "N'envoie jamais d'argent. Pour une rencontre, choisis un lieu public et préviens un proche. Signale tout comportement suspect.",
    },
    {
        q: "Comment savoir si c'est la bonne personne ?",
        a: "Prie, prenez le temps, observez les actes et demandez conseil à des personnes de confiance.",
    },
];

export default function Coach() {
    const pathname = usePathname();
    if (pathname.startsWith("/messages")) return null;

    return (
        <details className="fixed bottom-20 right-4 z-30 flex flex-col items-end lg:bottom-4">
            <summary className="ml-auto w-fit cursor-pointer list-none rounded-full bg-emerald-700 px-4 py-3 font-semibold text-white shadow-lg">
                💬<span className="hidden sm:inline"> Coach</span>
            </summary>
            <div className="mt-2 max-h-[60vh] w-72 overflow-y-auto rounded-2xl bg-white p-3 shadow-xl ring-1 ring-gray-200">
                {TIPS.map((t) => (
                    <details key={t.q} className="border-b border-gray-100 py-2 last:border-0">
                        <summary className="cursor-pointer text-sm font-semibold">{t.q}</summary>
                        <p className="mt-1 text-sm text-gray-600">{t.a}</p>
                    </details>
                ))}
            </div>
        </details>
    );
}