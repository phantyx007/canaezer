export type Entry = { keywords: string[]; answer: string };

export const KNOWLEDGE: Entry[] = [
    {
        keywords: ["profil", "photo", "ameliorer", "visible", "remarquer"],
        answer: "Ajoute une photo récente et nette, puis écris une bio sincère : ta foi, ton quotidien et ce que tu attends du mariage. Un profil complet attire bien plus de visites."
    },
    {
        keywords: ["premier pas", "message", "ecrire", "contacter", "aborder"],
        answer: "Écris un message court et respectueux. Parle d'un point précis de son profil et pose une question ouverte, plutôt qu'un simple « salut »."
    },
    {
        keywords: ["reponse", "repond pas", "ignore", "silence", "refus"],
        answer: "Ce n'est pas un jugement sur ta valeur. Respecte son silence, n'insiste pas et continue avec confiance : chaque rencontre a son moment."
    },
    {
        keywords: ["securite", "argent", "arnaque", "danger", "escroc"],
        answer: "N'envoie jamais d'argent ni de données bancaires. Pour une rencontre, choisis un lieu public et préviens un proche. Signale tout comportement suspect."
    },
    {
        keywords: ["bonne personne", "choix", "choisir", "sur", "certain"],
        answer: "Prie, prenez le temps, observez les actes plus que les mots, et demande conseil à des personnes de confiance avant de t'engager."
    },
    {
        keywords: ["demande", "quota", "limite", "5 par jour", "illimite"],
        answer: "5 demandes de contact par jour pour un compte gratuit. Avec Premium, c'est illimité."
    },
    {
        keywords: ["flouter", "flou", "pudeur", "cacher photo"],
        answer: "Dans Paramètres, active l'option de floutage : tes photos ne seront visibles qu'une fois en contact avec la personne."
    },
    {
        keywords: ["boost", "booster", "tete", "avant"],
        answer: "Pendant 1 heure, ton profil passe en tête de la première page de Découvrir. Un boost est offert au départ, et chaque offre Premium en inclut."
    },
    {
        keywords: ["visiteur", "vu mon profil", "qui a vu"],
        answer: "Le nombre de visiteurs est visible par tous. La liste complète (qui t'a vu) est réservée aux membres Premium."
    },
    {
        keywords: ["bloquer", "signaler", "harcelement", "importun"],
        answer: "Sur son profil ou dans la conversation, ouvre « Signaler ou bloquer ». Notre équipe examine chaque signalement rapidement."
    },
    {
        keywords: ["premium", "payer", "prix", "tarif", "abonnement"],
        answer: "15 jours à 3 000 FCFA, 1 mois à 5 000 FCFA, 3 mois à 10 000 FCFA, 6 mois à 15 000 FCFA, payable en une fois par Mobile Money ou carte."
    },
];

export const FALLBACK = "Je n'ai pas de réponse toute prête pour ça. Regarde du côté d'Aide & FAQ, ou pose ta question autrement.";

function normalize(s: string) {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function findAnswer(question: string): string {
    const q = normalize(question);
    let best: Entry | null = null;
    let bestScore = 0;
    for (const entry of KNOWLEDGE) {
        const score = entry.keywords.filter((k) => q.includes(normalize(k))).length;
        if (score > bestScore) { bestScore = score; best = entry; }
    }
    return best ? best.answer : FALLBACK;
}