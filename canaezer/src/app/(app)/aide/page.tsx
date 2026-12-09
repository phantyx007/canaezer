const FAQ = [
    {
        q: "Comment envoyer une demande de contact ?",
        a: "Ouvre un profil dans Découvrir et appuie sur Ajouter. Les membres gratuits ont 5 demandes par jour, Premium est illimité.",
    },
    {
        q: "Pourquoi mes photos ne sont-elles pas visibles ?",
        a: "Chaque photo est vérifiée avant d'apparaître. Tant qu'aucune photo n'est validée, ton profil n'apparaît pas dans Découvrir.",
    },
    {
        q: "Comment flouter mes photos ?",
        a: "Dans Paramètres, active l'option de floutage : tes photos ne seront visibles qu'une fois en contact.",
    },
    {
        q: "Comment fonctionne le Boost ?",
        a: "Pendant 1 heure, ton profil passe en tête de la première page de Découvrir. Un boost est offert, et les offres Premium en incluent.",
    },
    {
        q: "Comment signaler ou bloquer quelqu'un ?",
        a: "Sur son profil ou dans la conversation, ouvre « Signaler ou bloquer ». Notre équipe examine chaque signalement.",
    },
    {
        q: "Comment rester en sécurité ?",
        a: "N'envoie jamais d'argent ni de données bancaires. Pour une rencontre, choisis un lieu public et préviens un proche.",
    },
];

export default function AidePage() {
    return (
        <div className="mx-auto max-w-2xl">
            <h1 className="text-2xl font-bold">Aide &amp; FAQ</h1>
            <div className="mt-6 space-y-3">
                {FAQ.map((f) => (
                    <details key={f.q} className="rounded-2xl bg-white p-4 ring-1 ring-gray-200">
                        <summary className="cursor-pointer font-semibold">{f.q}</summary>
                        <p className="mt-2 text-sm text-gray-600">{f.a}</p>
                    </details>
                ))}
            </div>
        </div>
    );
}