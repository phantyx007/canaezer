import {
    CONFESSION, EDUCATION, MARITAL, MARRIAGE_VALUES, PRACTICE, TRAITS, labelOf,
} from "@/lib/onboarding/options";

export type ProfileData = {
    first_name: string;
    age_years: number;
    height_cm: number | null;
    country: string;
    region: string;
    residence_type: string;
    origin_country: string | null;
    confession: string;
    practice_frequency: string;
    marital_status: string;
    education: string;
    profession: string;
    wants_children: string;
    marriage_values: string[];
    seeking_traits: string[];
    bio: string | null;
};

const CHILDREN_TEXT: Record<string, string> = {
    oui: "Souhaite avoir des enfants",
    non: "Ne souhaite pas d'enfants",
    indifferent: "Indifférent(e) sur la question des enfants",
    deja: "A déjà des enfants",
};

export function ageFromBirthDate(birth: string) {
    const b = new Date(birth);
    const n = new Date();
    let age = n.getFullYear() - b.getFullYear();
    const m = n.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && n.getDate() < b.getDate())) age--;
    return age;
}

function Tag({ children }: { children: React.ReactNode }) {
    return (
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-800 ring-1 ring-emerald-200">
            {children}
        </span>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="mt-6">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
                {title}
            </h2>
            {children}
        </section>
    );
}

export default function ProfileDetails({
    p,
    hideBio = false,
}: {
    p: ProfileData;
    hideBio?: boolean;
}) {
    const place =
        p.residence_type === "diaspora"
            ? `Diaspora · ${p.region}, ${p.country}${p.origin_country ? ` · Originaire de ${p.origin_country}` : ""
            }`
            : `${p.region}, ${p.country}`;

    const values = p.marriage_values
        .map((v) => {
            const o = MARRIAGE_VALUES.find((x) => x.value === v);
            return o ? `${o.emoji ?? ""} ${o.label}`.trim() : null;
        })
        .filter((x): x is string => !!x);

    const traits = p.seeking_traits
        .map((v) => labelOf(TRAITS, v))
        .filter((x) => x !== "");

    return (
        <div>
            <h1 className="text-3xl font-bold">
                {p.first_name}, <span className="font-normal">{p.age_years} ans</span>
            </h1>
            <p className="mt-1 text-gray-600">📍 {place}</p>

            <div className="mt-4 flex flex-wrap gap-2">
                <Tag>{labelOf(MARITAL, p.marital_status)}</Tag>
                <Tag>{p.profession}</Tag>
                <Tag>{labelOf(EDUCATION, p.education)}</Tag>
                {p.height_cm ? <Tag>{p.height_cm} cm</Tag> : null}
            </div>

            {!hideBio && p.bio && (
                <Section title="À propos">
                    <p className="whitespace-pre-line leading-relaxed text-gray-700">{p.bio}</p>
                </Section>
            )}

            <Section title="Foi">
                <div className="flex flex-wrap gap-2">
                    <Tag>✝️ {labelOf(CONFESSION, p.confession)}</Tag>
                    <Tag>{labelOf(PRACTICE, p.practice_frequency)}</Tag>
                </div>
            </Section>

            <Section title="Vision du mariage">
                <div className="flex flex-wrap gap-2">
                    {values.map((v) => (
                        <Tag key={v}>{v}</Tag>
                    ))}
                </div>
            </Section>

            <Section title="Qualités recherchées">
                <div className="flex flex-wrap gap-2">
                    {traits.map((t) => (
                        <Tag key={t}>{t}</Tag>
                    ))}
                </div>
            </Section>

            <Section title="Projet de vie">
                <p className="text-gray-700">{CHILDREN_TEXT[p.wants_children] ?? ""}</p>
            </Section>
        </div>
    );
}