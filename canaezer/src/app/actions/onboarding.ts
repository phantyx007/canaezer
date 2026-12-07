"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
    CHILDREN, CONFESSION, COUNTRIES_AFRICA, COUNTRIES_DIASPORA, COUNTRIES_ORIGIN,
    DISCOVERY, EDUCATION, GENDERS, MARITAL, MARRIAGE_VALUES, PRACTICE, RESIDENCE,
    TRAITS, values,
} from "@/lib/onboarding/options";

type StepResult = { error?: string };

const text = (v: unknown, max: number) =>
    typeof v === "string" ? v.trim().slice(0, max) : "";

const oneOf = (v: unknown, allowed: readonly string[]) =>
    typeof v === "string" && allowed.includes(v) ? v : null;

const pickMany = (v: unknown, allowed: readonly string[]) =>
    Array.isArray(v)
        ? Array.from(
            new Set(v.filter((x): x is string => typeof x === "string" && allowed.includes(x)))
        )
        : [];

function ageFrom(birth: string) {
    const b = new Date(birth);
    const n = new Date();
    let age = n.getFullYear() - b.getFullYear();
    const m = n.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && n.getDate() < b.getDate())) age--;
    return age;
}

function buildDate(d: unknown, m: unknown, y: unknown): string | null {
    const day = Number(d), month = Number(m), year = Number(y);
    if (![day, month, year].every(Number.isInteger)) return null;
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (
        dt.getUTCFullYear() !== year ||
        dt.getUTCMonth() !== month - 1 ||
        dt.getUTCDate() !== day
    )
        return null;
    const iso = dt.toISOString().slice(0, 10);
    const age = ageFrom(iso);
    return age >= 18 && age <= 90 ? iso : null;
}

/* ---------- Étapes 1 à 7 ---------- */
export async function saveStep(
    step: number,
    payload: Record<string, unknown>
): Promise<StepResult> {
    if (!Number.isInteger(step) || step < 1 || step > 7)
        return { error: "Étape invalide." };

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: "Session expirée. Reconnecte-toi." };

    const { data: current } = await supabase
        .from("profiles")
        .select("gender, onboarding_step, onboarding_completed")
        .eq("id", user.id)
        .single();
    if (!current) return { error: "Profil introuvable." };
    if (current.onboarding_completed)
        return { error: "Ton profil est déjà complété." };

    const fields: Record<string, unknown> = {};

    switch (step) {
        case 1: {
            const first = text(payload.first_name, 40);
            if (first.length < 2) return { error: "Indique ton prénom." };
            fields.first_name = first;
            fields.discovery_source = oneOf(payload.discovery_source, values(DISCOVERY));
            break;
        }
        case 2: {
            // Le genre est définitif : on ne le change plus une fois enregistré
            if (!current.gender) {
                const g = oneOf(payload.gender, values(GENDERS));
                if (!g) return { error: "Choisis une option." };
                fields.gender = g;
            }
            break;
        }
        case 3: {
            const iso = buildDate(payload.day, payload.month, payload.year);
            if (!iso) return { error: "Date de naissance invalide (18 ans minimum)." };
            fields.birth_date = iso;
            break;
        }
        case 4: {
            const marital = oneOf(payload.marital_status, values(MARITAL));
            const kids = oneOf(payload.wants_children, values(CHILDREN));
            if (!marital || !kids) return { error: "Réponds aux deux questions." };
            fields.marital_status = marital;
            fields.wants_children = kids;
            break;
        }
        case 5: {
            const job = text(payload.profession, 80);
            const edu = oneOf(payload.education, values(EDUCATION));
            const height = Number(payload.height_cm);
            if (job.length < 2 || !edu) return { error: "Complète ta profession et tes études." };
            if (!Number.isInteger(height) || height < 120 || height > 230)
                return { error: "Taille invalide (entre 120 et 230 cm)." };
            fields.profession = job;
            fields.education = edu;
            fields.height_cm = height;
            break;
        }
        case 6: {
            const res = oneOf(payload.residence_type, values(RESIDENCE));
            if (!res) return { error: "Indique où tu vis." };
            const list = res === "afrique" ? COUNTRIES_AFRICA : COUNTRIES_DIASPORA;
            const country = oneOf(payload.country, list);
            const city = text(payload.region, 80);
            if (!country) return { error: "Choisis ton pays de résidence." };

            let origin: string | null = null;
            if (res === "diaspora") {
                origin = oneOf(payload.origin_country, COUNTRIES_ORIGIN);
                if (!origin) return { error: "Choisis ton pays d'origine." };
            }

            if (city.length < 2) return { error: "Indique ta ville." };
            fields.residence_type = res;
            fields.country = country;
            fields.origin_country = origin;
            fields.region = city;
            break;
        }
        case 7: {
            const conf = oneOf(payload.confession, values(CONFESSION));
            const prac = oneOf(payload.practice_frequency, values(PRACTICE));
            const vals = pickMany(payload.marriage_values, values(MARRIAGE_VALUES));
            const traits = pickMany(payload.seeking_traits, values(TRAITS));
            if (!conf || !prac) return { error: "Indique ta confession et ta pratique." };
            if (vals.length < 2 || vals.length > 3)
                return { error: "Choisis 2 ou 3 réponses sur le sens du mariage." };
            if (traits.length < 2 || traits.length > 3)
                return { error: "Choisis 2 ou 3 qualités recherchées." };
            fields.confession = conf;
            fields.practice_frequency = prac;
            fields.marriage_values = vals;
            fields.seeking_traits = traits;
            break;
        }
    }

    const nextStep = Math.max(current.onboarding_step ?? 1, Math.min(step + 1, 8));
    const { error } = await supabase
        .from("profiles")
        .update({ ...fields, onboarding_step: nextStep })
        .eq("id", user.id);

    if (error) return { error: "Enregistrement impossible. Réessaie." };
    return {};
}

/* ---------- Génération de la bio ---------- */
type BioProfile = {
    residence_type: string; origin_country: string | null;
    first_name: string; gender: string; birth_date: string;
    marital_status: string; profession: string; country: string; region: string;
    confession: string; practice_frequency: string; wants_children: string;
    marriage_values: string[]; seeking_traits: string[];
};

function joinList(items: string[]) {
    if (items.length <= 1) return items.join("");
    return items.slice(0, -1).join(", ") + " et " + items[items.length - 1];
}

function buildBio(p: BioProfile): string {
    const isMan = p.gender === "homme";
    const age = ageFrom(p.birth_date);

    const marital =
        p.marital_status === "divorce" ? (isMan ? "divorcé" : "divorcée")
            : p.marital_status === "veuf" ? (isMan ? "veuf" : "veuve")
                : "célibataire";

    const faithMap: Record<string, string> = {
        catholique: "catholique",
        protestant: isMan ? "protestant" : "protestante",
        evangelique: "évangélique",
        pentecotiste: "pentecôtiste",
        orthodoxe: "orthodoxe",
        adventiste: "adventiste",
        autre: isMan ? "chrétien" : "chrétienne",
    };

    const practiceMap: Record<string, string> = {
        chaque_semaine: "je vais à l'église chaque semaine",
        plusieurs_fois_mois: "je vais à l'église plusieurs fois par mois",
        occasionnel: "je fréquente l'église de temps en temps",
        rarement: "je fréquente rarement l'église",
    };

    const childrenMap: Record<string, string> = {
        oui: "Je souhaite avoir des enfants.",
        non: "Je ne souhaite pas avoir d'enfants.",
        indifferent: "La question des enfants reste ouverte pour moi.",
        deja: "J'ai déjà des enfants.",
    };

    const vals = p.marriage_values
        .map((v) => MARRIAGE_VALUES.find((o) => o.value === v)?.label.toLowerCase())
        .filter((x): x is string => !!x);

    const traits = p.seeking_traits
        .map((v) => {
            const t = TRAITS.find((o) => o.value === v);
            return t ? (isMan ? t.fem : t.masc) : null;
        })
        .filter((x): x is string => !!x);

    const originPart =
        p.residence_type === "diaspora" && p.origin_country
            ? `Mon pays d'origine : ${p.origin_country}. `
            : "";

    const parts = [
        `Je m'appelle ${p.first_name}, j'ai ${age} ans et je suis ${marital}. ${originPart}Je vis à ${p.region} (${p.country}).`,
        `Je suis ${faithMap[p.confession] ?? "chrétien(ne)"} et ${practiceMap[p.practice_frequency] ?? "je suis croyant(e)"}.`,
        `Côté vie professionnelle : ${p.profession}.`,
        vals.length ? `Pour moi, le mariage, c'est ${joinList(vals)}.` : "",
        childrenMap[p.wants_children] ?? "",
        traits.length
            ? `Je souhaite rencontrer ${isMan ? "une femme" : "un homme"} ${joinList(traits)}.`
            : "",
    ];

    return parts.filter(Boolean).join(" ").slice(0, 1000);
}

/* ---------- Étape 8 : finalisation ---------- */
export async function finishOnboarding(blur: boolean): Promise<StepResult> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: "Session expirée. Reconnecte-toi." };

    const { data: p } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
    if (!p) return { error: "Profil introuvable." };
    if (p.onboarding_completed) redirect("/tableau-de-bord");

    const complete =
        p.first_name && p.gender && p.birth_date && p.marital_status &&
        p.profession && p.education && p.height_cm && p.residence_type &&
        p.country && p.region && p.confession && p.practice_frequency &&
        p.wants_children &&
        (p.residence_type !== "diaspora" || p.origin_country) &&
        (p.marriage_values?.length ?? 0) >= 2 &&
        (p.seeking_traits?.length ?? 0) >= 2;

    if (!complete)
        return { error: "Certaines étapes précédentes sont incomplètes." };

    const { count } = await supabase
        .from("profile_photos")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

    if (!count || count < 1) return { error: "Ajoute au moins une photo." };

    const bio = p.bio && String(p.bio).trim() ? p.bio : buildBio(p as BioProfile);

    const { error } = await supabase
        .from("profiles")
        .update({
            bio,
            blur_photos: blur === true,
            onboarding_step: 8,
            onboarding_completed: true,
        })
        .eq("id", user.id);

    if (error) return { error: "Finalisation impossible. Réessaie." };

    redirect("/tableau-de-bord");
}