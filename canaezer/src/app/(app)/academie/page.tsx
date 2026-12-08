const LESSONS = [
    {
        icon: "📖",
        title: "Les critères essentiels du choix",
        verse: "2 Corinthiens 6:14 · Proverbes 31:30",
        points: [
            "Regarde la foi vécue au quotidien, pas seulement l'étiquette d'une église.",
            "Observe le caractère : honnêteté, maîtrise de soi, respect des autres.",
            "Parlez tôt des enfants, de l'argent, du lieu de vie et des familles.",
            "Distingue ce qui est indispensable de ce qui est une simple préférence.",
        ],
    },
    {
        icon: "🤝",
        title: "Réussir la période de connaissance",
        verse: "1 Corinthiens 13:4-7",
        points: [
            "Prenez le temps : une décision pour la vie ne se presse pas.",
            "Posez des limites claires et respectez celles de l'autre.",
            "Impliquez des personnes de confiance : famille, pasteur, prêtre ou aînés.",
            "N'envoie jamais d'argent à quelqu'un rencontré en ligne.",
            "Pour une première rencontre, choisis un lieu public et préviens un proche.",
        ],
    },
    {
        icon: "🙏",
        title: "Discerner dans la prière",
        verse: "Jacques 1:5 · Proverbes 15:22",
        points: [
            "Demande la sagesse à Dieu avant et pendant la relation.",
            "Sois attentif à la paix intérieure, mais aussi aux faits.",
            "Écoute les conseils de chrétiens qui te connaissent bien.",
        ],
    },
];

export default function AcademiePage() {
    return (
        <div className="mx-auto max-w-2xl">
            <h1 className="text-2xl font-bold">Académie du mariage</h1>
            <p className="mt-1 text-sm text-gray-600">Apprends et prépare-toi</p>

            <div className="mt-6 space-y-3">
                {LESSONS.map((l) => (
                    <details key={l.title} className="rounded-2xl bg-white p-4 ring-1 ring-gray-200">
                        <summary className="cursor-pointer font-semibold">
                            {l.icon} {l.title}
                        </summary>
                        <p className="mt-3 text-sm font-semibold text-emerald-700">À lire : {l.verse}</p>
                        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-gray-700">
                            {l.points.map((p) => (
                                <li key={p}>{p}</li>
                            ))}
                        </ul>
                    </details>
                ))}
            </div>
        </div>
    );
}