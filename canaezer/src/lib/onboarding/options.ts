export type Opt = { value: string; label: string; emoji?: string };
export type Trait = { value: string; label: string; masc: string; fem: string };

export const values = (list: readonly { value: string }[]) =>
    list.map((x) => x.value);

export const DISCOVERY: Opt[] = [
    { value: "tiktok", label: "TikTok", emoji: "🎵" },
    { value: "instagram", label: "Instagram", emoji: "📸" },
    { value: "facebook", label: "Facebook", emoji: "👍" },
    { value: "youtube", label: "YouTube", emoji: "▶️" },
    { value: "whatsapp", label: "Recommandation", emoji: "💬" },
    { value: "eglise", label: "Mon église", emoji: "⛪" },
    { value: "autre", label: "Autre", emoji: "🔎" },
];

export const GENDERS: Opt[] = [
    { value: "homme", label: "Un homme", emoji: "👨" },
    { value: "femme", label: "Une femme", emoji: "👩" },
];

export const MARITAL: Opt[] = [
    { value: "celibataire", label: "Célibataire", emoji: "💚" },
    { value: "divorce", label: "Divorcé(e)", emoji: "🔄" },
    { value: "veuf", label: "Veuf / Veuve", emoji: "🕊️" },
];

export const CHILDREN: Opt[] = [
    { value: "oui", label: "J'en veux" },
    { value: "non", label: "Je n'en veux pas" },
    { value: "indifferent", label: "Indifférent(e)" },
    { value: "deja", label: "J'en ai déjà" },
];

export const EDUCATION: Opt[] = [
    { value: "bac", label: "Bac" },
    { value: "bac2", label: "Bac+2" },
    { value: "bac3", label: "Bac+3" },
    { value: "bac5", label: "Bac+5" },
    { value: "doctorat", label: "Doctorat" },
    { value: "autre", label: "Autre" },
];

export const RESIDENCE: Opt[] = [
    { value: "afrique", label: "En Afrique", emoji: "🌍" },
    { value: "diaspora", label: "Diaspora", emoji: "✈️" },
];

export const COUNTRIES_AFRICA = [
    "Togo", "Bénin", "Côte d'Ivoire", "Sénégal", "Cameroun", "RD Congo",
    "Congo", "Gabon", "Burkina Faso", "Mali", "Niger", "Guinée", "Ghana",
    "Nigeria", "Madagascar", "Burundi", "Rwanda", "Tchad", "Centrafrique",
    "Autre pays d'Afrique",
];

export const COUNTRIES_DIASPORA = [
    "France", "Belgique", "Suisse", "Luxembourg", "Canada", "États-Unis",
    "Royaume-Uni", "Allemagne", "Italie", "Espagne", "Pays-Bas", "Autre pays",
];

export const COUNTRIES_ORIGIN = [
    ...COUNTRIES_AFRICA,
    "Antilles / Haïti",
    "Autre pays",
];

export const CONFESSION: Opt[] = [
    { value: "catholique", label: "Catholique" },
    { value: "protestant", label: "Protestant(e)" },
    { value: "evangelique", label: "Évangélique" },
    { value: "pentecotiste", label: "Pentecôtiste" },
    { value: "orthodoxe", label: "Orthodoxe" },
    { value: "adventiste", label: "Adventiste" },
    { value: "autre", label: "Autre confession chrétienne" },
];

export const PRACTICE: Opt[] = [
    { value: "chaque_semaine", label: "Chaque semaine" },
    { value: "plusieurs_fois_mois", label: "Plusieurs fois par mois" },
    { value: "occasionnel", label: "De temps en temps" },
    { value: "rarement", label: "Rarement" },
];

export const MARRIAGE_VALUES: Opt[] = [
    { value: "famille", label: "Fonder une famille", emoji: "👨‍👩‍👧" },
    { value: "partenaire", label: "Un partenaire de vie", emoji: "💞" },
    { value: "foi", label: "Grandir ensemble dans la foi", emoji: "✝️" },
    { value: "foyer", label: "Construire un foyer stable", emoji: "🏡" },
    { value: "soutien", label: "Un soutien mutuel", emoji: "🤝" },
    { value: "service", label: "Servir Dieu à deux", emoji: "🙏" },
];

export const TRAITS: Trait[] = [
    { value: "pratiquant", label: "Pratiquant(e)", masc: "pratiquant", fem: "pratiquante" },
    { value: "priere", label: "Fervent(e) dans la prière", masc: "fervent dans la prière", fem: "fervente dans la prière" },
    { value: "bienveillant", label: "Bienveillant(e)", masc: "bienveillant", fem: "bienveillante" },
    { value: "sincere", label: "Sincère", masc: "sincère", fem: "sincère" },
    { value: "ambitieux", label: "Ambitieux(se)", masc: "ambitieux", fem: "ambitieuse" },
    { value: "famille", label: "Attaché(e) à la famille", masc: "attaché à la famille", fem: "attachée à la famille" },
    { value: "cultive", label: "Cultivé(e)", masc: "cultivé", fem: "cultivée" },
    { value: "humour", label: "Plein(e) d'humour", masc: "plein d'humour", fem: "pleine d'humour" },
    { value: "calme", label: "Calme et posé(e)", masc: "calme et posé", fem: "calme et posée" },
];
export const labelOf = (
    list: readonly { value: string; label: string }[],
    v: string | null | undefined
) => list.find((o) => o.value === v)?.label ?? "";