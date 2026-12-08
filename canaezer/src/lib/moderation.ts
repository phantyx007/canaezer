export const REJECT_REASONS = [
    "Ton visage n'est pas visible",
    "Photo inappropriée",
    "Photo qui n'est pas la tienne",
    "Photo de mauvaise qualité",
    "Plusieurs personnes sur la photo",
    "Autre raison",
] as const;

export const REPORT_REASONS = [
    { value: "faux_profil", label: "Faux profil ou photos volées" },
    { value: "arnaque", label: "Arnaque ou demande d'argent" },
    { value: "harcelement", label: "Harcèlement ou propos déplacés" },
    { value: "contenu_inapproprie", label: "Contenu inapproprié" },
    { value: "autre", label: "Autre" },
] as const;

export const reportLabel = (value: string) =>
    REPORT_REASONS.find((r) => r.value === value)?.label ?? value;