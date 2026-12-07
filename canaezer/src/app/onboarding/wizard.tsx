"use client";

import { useState, useTransition, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { saveStep, finishOnboarding } from "@/app/actions/onboarding";
import {
    CHILDREN, CONFESSION, COUNTRIES_AFRICA, COUNTRIES_DIASPORA, COUNTRIES_ORIGIN,
    DISCOVERY, EDUCATION, GENDERS, MARITAL, MARRIAGE_VALUES, PRACTICE, RESIDENCE,
    TRAITS,
} from "@/lib/onboarding/options";

export type InitialData = {
    first_name: string; discovery_source: string; gender: string;
    birth_day: string; birth_month: string; birth_year: string;
    marital_status: string; wants_children: string;
    profession: string; education: string; height_cm: string;
    residence_type: string; country: string; origin_country: string; region: string;
    confession: string; practice_frequency: string;
    marriage_values: string[]; seeking_traits: string[];
    blur_photos: boolean; step: number;
};

const MONTHS = [
    "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
    "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const INPUT =
    "w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-gray-900 focus:border-emerald-600 focus:outline-none";

function Choice({
    selected, onClick, disabled, children,
}: {
    selected: boolean; onClick: () => void; disabled?: boolean; children: ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition disabled:opacity-50 ${selected
                    ? "border-emerald-600 bg-emerald-100 text-emerald-900"
                    : "border-gray-200 bg-white text-gray-700 hover:border-emerald-300"
                }`}
        >
            {children}
        </button>
    );
}

function Label({ children }: { children: ReactNode }) {
    return <p className="mb-2 mt-5 text-sm font-semibold text-gray-800">{children}</p>;
}

async function compress(file: File): Promise<Blob> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1080 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("compression"))),
            "image/webp",
            0.82
        )
    );
}

export default function Wizard({
    userId, initial, photos: initialPhotos,
}: {
    userId: string;
    initial: InitialData;
    photos: { position: number; url: string }[];
}) {
    const [step, setStep] = useState(Math.min(Math.max(initial.step, 1), 8));
    const [d, setD] = useState<InitialData>(initial);
    const [genderLocked, setGenderLocked] = useState(initial.gender !== "");
    const [error, setError] = useState("");
    const [pending, startTransition] = useTransition();
    const [busySlot, setBusySlot] = useState<number | null>(null);
    const [photos, setPhotos] = useState<Record<number, string | null>>({
        1: initialPhotos.find((p) => p.position === 1)?.url ?? null,
        2: initialPhotos.find((p) => p.position === 2)?.url ?? null,
        3: initialPhotos.find((p) => p.position === 3)?.url ?? null,
    });

    const set = <K extends keyof InitialData>(key: K, value: InitialData[K]) =>
        setD((prev) => ({ ...prev, [key]: value }));

    function toggle(key: "marriage_values" | "seeking_traits", value: string) {
        setD((prev) => {
            const cur = prev[key];
            if (cur.includes(value)) return { ...prev, [key]: cur.filter((x) => x !== value) };
            if (cur.length >= 3) return prev;
            return { ...prev, [key]: [...cur, value] };
        });
    }

    const photoCount = Object.values(photos).filter(Boolean).length;
    const height = Number(d.height_cm);

    const canContinue = !!(() => {
        switch (step) {
            case 1: return d.first_name.trim().length >= 2;
            case 2: return d.gender !== "";
            case 3: return d.birth_day && d.birth_month && d.birth_year;
            case 4: return d.marital_status && d.wants_children;
            case 5: return d.profession.trim().length >= 2 && d.education && height >= 120 && height <= 230;
            case 6: return d.residence_type && d.country && d.region.trim().length >= 2 && (d.residence_type !== "diaspora" || d.origin_country);
            case 7: return d.confession && d.practice_frequency && d.marriage_values.length >= 2 && d.seeking_traits.length >= 2;
            case 8: return photoCount >= 1;
            default: return false;
        }
    })();

    function payloadFor(s: number): Record<string, unknown> {
        switch (s) {
            case 1: return { first_name: d.first_name, discovery_source: d.discovery_source };
            case 2: return { gender: d.gender };
            case 3: return { day: d.birth_day, month: d.birth_month, year: d.birth_year };
            case 4: return { marital_status: d.marital_status, wants_children: d.wants_children };
            case 5: return { profession: d.profession, education: d.education, height_cm: d.height_cm };
            case 6: return { residence_type: d.residence_type, country: d.country, origin_country: d.origin_country, region: d.region };
            case 7: return {
                confession: d.confession, practice_frequency: d.practice_frequency,
                marriage_values: d.marriage_values, seeking_traits: d.seeking_traits,
            };
            default: return {};
        }
    }

    function next() {
        setError("");
        startTransition(async () => {
            if (step === 8) {
                const res = await finishOnboarding(d.blur_photos);
                if (res?.error) setError(res.error);
                return;
            }
            const res = await saveStep(step, payloadFor(step));
            if (res.error) {
                setError(res.error);
                return;
            }
            if (step === 2) setGenderLocked(true);
            setStep(step + 1);
            window.scrollTo({ top: 0 });
        });
    }

    function back() {
        setError("");
        if (step > 1) setStep(step - 1);
    }

    async function onPickPhoto(position: number, file: File | undefined) {
        if (!file) return;
        setError("");
        if (!file.type.startsWith("image/")) {
            setError("Choisis un fichier image.");
            return;
        }
        if (file.size > 15 * 1024 * 1024) {
            setError("Photo trop lourde (15 Mo maximum).");
            return;
        }
        setBusySlot(position);
        try {
            const blob = await compress(file);
            const supabase = createClient();
            const path = `${userId}/${position}.webp`;

            const up = await supabase.storage
                .from("profile-photos")
                .upload(path, blob, { upsert: true, contentType: blob.type || "image/webp" });
            if (up.error) throw up.error;

            await supabase.from("profile_photos").delete().eq("user_id", userId).eq("position", position);
            const ins = await supabase
                .from("profile_photos")
                .insert({ user_id: userId, storage_path: path, position });
            if (ins.error) throw ins.error;

            setPhotos((p) => ({ ...p, [position]: URL.createObjectURL(blob) }));
        } catch {
            setError("Envoi de la photo impossible. Réessaie.");
        } finally {
            setBusySlot(null);
        }
    }

    async function removePhoto(position: number) {
        setError("");
        setBusySlot(position);
        try {
            const supabase = createClient();
            await supabase.from("profile_photos").delete().eq("user_id", userId).eq("position", position);
            await supabase.storage.from("profile-photos").remove([`${userId}/${position}.webp`]);
            setPhotos((p) => ({ ...p, [position]: null }));
        } catch {
            setError("Suppression impossible. Réessaie.");
        } finally {
            setBusySlot(null);
        }
    }

    const countries = d.residence_type === "diaspora" ? COUNTRIES_DIASPORA : COUNTRIES_AFRICA;
    const thisYear = new Date().getFullYear();
    const years = Array.from({ length: 63 }, (_, i) => String(thisYear - 18 - i));

    return (
        <main className="min-h-screen bg-emerald-50 text-gray-900">
            {/* Barre de progression */}
            <div className="sticky top-0 z-10 bg-white px-4 py-3 shadow-sm">
                <div className="mx-auto max-w-md">
                    <div className="mb-1 flex justify-between text-xs font-semibold text-emerald-700">
                        <span>Étape {step}/8</span>
                        <span>{Math.round((step / 8) * 100)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-200">
                        <div
                            className="h-2 rounded-full bg-emerald-600 transition-all"
                            style={{ width: `${(step / 8) * 100}%` }}
                        />
                    </div>
                </div>
            </div>

            <div className="mx-auto max-w-md px-4 pb-32 pt-8">
                {/* ÉTAPE 1 */}
                {step === 1 && (
                    <section>
                        <h1 className="text-center text-2xl font-bold">Bienvenue sur CanaEzer 🙏</h1>
                        <p className="mt-1 text-center text-sm text-gray-600">Commençons par faire connaissance</p>
                        <Label>Ton prénom</Label>
                        <input
                            className={INPUT}
                            value={d.first_name}
                            maxLength={40}
                            onChange={(e) => set("first_name", e.target.value)}
                            placeholder="Ex : Samuel"
                        />
                        <Label>Comment nous as-tu découverts ? (facultatif)</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {DISCOVERY.map((o) => (
                                <Choice
                                    key={o.value}
                                    selected={d.discovery_source === o.value}
                                    onClick={() => set("discovery_source", o.value)}
                                >
                                    {o.emoji} {o.label}
                                </Choice>
                            ))}
                        </div>
                    </section>
                )}

                {/* ÉTAPE 2 */}
                {step === 2 && (
                    <section>
                        <h1 className="text-center text-2xl font-bold">Je suis... 👋</h1>
                        <p className="mt-1 text-center text-sm text-gray-600">
                            Cette information détermine les profils que tu verras
                        </p>
                        <div className="mt-6 grid grid-cols-2 gap-3">
                            {GENDERS.map((o) => (
                                <button
                                    key={o.value}
                                    type="button"
                                    disabled={genderLocked}
                                    onClick={() => set("gender", o.value)}
                                    className={`rounded-2xl border-2 p-6 text-center transition disabled:cursor-not-allowed ${d.gender === o.value
                                            ? "border-emerald-600 bg-emerald-100"
                                            : "border-gray-200 bg-white hover:border-emerald-300"
                                        } ${genderLocked && d.gender !== o.value ? "opacity-40" : ""}`}
                                >
                                    <div className="text-4xl">{o.emoji}</div>
                                    <div className="mt-2 font-semibold">{o.label}</div>
                                    <div className="mt-2 text-xs text-gray-500">
                                        → Je verrai des profils {o.value === "homme" ? "de femmes" : "d'hommes"}
                                    </div>
                                </button>
                            ))}
                        </div>
                        <p className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                            <strong>Important :</strong> ce choix est définitif et ne pourra pas être modifié.
                        </p>
                    </section>
                )}

                {/* ÉTAPE 3 */}
                {step === 3 && (
                    <section>
                        <h1 className="text-center text-2xl font-bold">Quel âge as-tu ? 🎂</h1>
                        <p className="mt-1 text-center text-sm text-gray-600">Pour vérifier ton éligibilité (18 ans minimum)</p>
                        <Label>Date de naissance</Label>
                        <div className="grid grid-cols-3 gap-2">
                            <select className={INPUT} value={d.birth_day} onChange={(e) => set("birth_day", e.target.value)}>
                                <option value="">Jour</option>
                                {Array.from({ length: 31 }, (_, i) => (
                                    <option key={i + 1} value={String(i + 1)}>{i + 1}</option>
                                ))}
                            </select>
                            <select className={INPUT} value={d.birth_month} onChange={(e) => set("birth_month", e.target.value)}>
                                <option value="">Mois</option>
                                {MONTHS.map((m, i) => (
                                    <option key={m} value={String(i + 1)}>{m}</option>
                                ))}
                            </select>
                            <select className={INPUT} value={d.birth_year} onChange={(e) => set("birth_year", e.target.value)}>
                                <option value="">Année</option>
                                {years.map((y) => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                        </div>
                    </section>
                )}

                {/* ÉTAPE 4 */}
                {step === 4 && (
                    <section>
                        <h1 className="text-center text-2xl font-bold">Ta situation 💍</h1>
                        <Label>État civil</Label>
                        <div className="grid gap-2">
                            {MARITAL.map((o) => (
                                <Choice key={o.value} selected={d.marital_status === o.value} onClick={() => set("marital_status", o.value)}>
                                    {o.emoji} {o.label}
                                </Choice>
                            ))}
                        </div>
                        <Label>Enfants</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {CHILDREN.map((o) => (
                                <Choice key={o.value} selected={d.wants_children === o.value} onClick={() => set("wants_children", o.value)}>
                                    {o.label}
                                </Choice>
                            ))}
                        </div>
                    </section>
                )}

                {/* ÉTAPE 5 */}
                {step === 5 && (
                    <section>
                        <h1 className="text-center text-2xl font-bold">Parle-nous de toi 💼</h1>
                        <Label>Profession</Label>
                        <input
                            className={INPUT}
                            value={d.profession}
                            maxLength={80}
                            onChange={(e) => set("profession", e.target.value)}
                            placeholder="Ex : Ingénieur, Infirmière, Étudiant..."
                        />
                        <Label>Niveau d&apos;études</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {EDUCATION.map((o) => (
                                <Choice key={o.value} selected={d.education === o.value} onClick={() => set("education", o.value)}>
                                    {o.label}
                                </Choice>
                            ))}
                        </div>
                        <Label>Taille en cm</Label>
                        <input
                            className={INPUT}
                            type="number"
                            inputMode="numeric"
                            min={120}
                            max={230}
                            value={d.height_cm}
                            onChange={(e) => set("height_cm", e.target.value)}
                            placeholder="Ex : 170"
                        />
                    </section>
                )}

                {/* ÉTAPE 6 */}
                {step === 6 && (
                    <section>
                        <h1 className="text-center text-2xl font-bold">Où vis-tu ? 📍</h1>
                        <p className="mt-1 text-center text-sm text-gray-600">Pour te trouver des profils proches</p>
                        <div className="mt-5 grid grid-cols-2 gap-2">
                            {RESIDENCE.map((o) => (
                                <Choice
                                    key={o.value}
                                    selected={d.residence_type === o.value}
                                    onClick={() => {
                                        if (d.residence_type !== o.value) {
                                            set("residence_type", o.value);
                                            set("country", "");
                                            set("origin_country", "");
                                        }
                                    }}
                                >
                                    {o.emoji} {o.label}
                                </Choice>
                            ))}
                        </div>
                        {d.residence_type && (
                            <>
                                {d.residence_type === "diaspora" && (
                                    <>
                                        <Label>Pays d&apos;origine</Label>
                                        <select
                                            className={INPUT}
                                            value={d.origin_country}
                                            onChange={(e) => set("origin_country", e.target.value)}
                                        >
                                            <option value="">Sélectionne ton pays d&apos;origine</option>
                                            {COUNTRIES_ORIGIN.map((c) => (
                                                <option key={c} value={c}>{c}</option>
                                            ))}
                                        </select>
                                    </>
                                )}
                                <Label>{d.residence_type === "diaspora" ? "Pays de résidence" : "Pays"}</Label>
                                <select className={INPUT} value={d.country} onChange={(e) => set("country", e.target.value)}>
                                    <option value="">Sélectionne ton pays</option>
                                    {countries.map((c) => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>
                                <Label>Ta ville de résidence</Label>
                                <input
                                    className={INPUT}
                                    value={d.region}
                                    maxLength={80}
                                    onChange={(e) => set("region", e.target.value)}
                                    placeholder="Ta ville"
                                />
                            </>
                        )}
                    </section>
                )}

                {/* ÉTAPE 7 */}
                {step === 7 && (
                    <section>
                        <h1 className="text-center text-2xl font-bold">Ta foi et tes valeurs ✝️</h1>
                        <p className="mt-1 text-center text-sm text-gray-600">Pour trouver quelqu&apos;un qui te correspond</p>

                        <Label>Ta confession</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {CONFESSION.map((o) => (
                                <Choice key={o.value} selected={d.confession === o.value} onClick={() => set("confession", o.value)}>
                                    {o.label}
                                </Choice>
                            ))}
                        </div>

                        <Label>Fréquence de ta pratique (église, culte)</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {PRACTICE.map((o) => (
                                <Choice key={o.value} selected={d.practice_frequency === o.value} onClick={() => set("practice_frequency", o.value)}>
                                    {o.label}
                                </Choice>
                            ))}
                        </div>

                        <Label>Pour toi, le mariage c&apos;est... (choisis 2 à 3)</Label>
                        <div className="grid gap-2">
                            {MARRIAGE_VALUES.map((o) => (
                                <Choice key={o.value} selected={d.marriage_values.includes(o.value)} onClick={() => toggle("marriage_values", o.value)}>
                                    {o.emoji} {o.label}
                                </Choice>
                            ))}
                        </div>

                        <Label>Tu recherches quelqu&apos;un de... (choisis 2 à 3)</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {TRAITS.map((o) => (
                                <Choice key={o.value} selected={d.seeking_traits.includes(o.value)} onClick={() => toggle("seeking_traits", o.value)}>
                                    {o.label}
                                </Choice>
                            ))}
                        </div>

                        <p className="mt-5 rounded-xl bg-emerald-100 p-3 text-sm text-emerald-900">
                            ✨ On génère automatiquement ta bio à partir de tes choix. Tu pourras la modifier plus tard.
                        </p>
                    </section>
                )}

                {/* ÉTAPE 8 */}
                {step === 8 && (
                    <section>
                        <h1 className="text-center text-2xl font-bold">Ajoute tes photos 📷</h1>
                        <p className="mt-1 text-center text-sm text-gray-600">Au moins 1 photo, jusqu&apos;à 3</p>
                        <div className="mt-6 grid grid-cols-3 gap-3">
                            {[1, 2, 3].map((pos) => (
                                <div key={pos} className="relative">
                                    <label
                                        className={`flex aspect-[3/4] cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed ${photos[pos] ? "border-emerald-500" : "border-gray-300 bg-white"
                                            }`}
                                    >
                                        {photos[pos] ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={photos[pos]!} alt={`Photo ${pos}`} className="h-full w-full object-cover" />
                                        ) : (
                                            <span className="px-1 text-center text-xs text-gray-500">
                                                {busySlot === pos ? "Envoi..." : `Photo ${pos}`}
                                            </span>
                                        )}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            disabled={busySlot !== null}
                                            onChange={(e) => {
                                                onPickPhoto(pos, e.target.files?.[0]);
                                                e.target.value = "";
                                            }}
                                        />
                                    </label>
                                    {photos[pos] && (
                                        <button
                                            type="button"
                                            onClick={() => removePhoto(pos)}
                                            disabled={busySlot !== null}
                                            className="absolute right-1 top-1 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white"
                                            aria-label={`Supprimer la photo ${pos}`}
                                        >
                                            ✕
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <label className="mt-6 flex items-start gap-3 rounded-xl bg-emerald-100 p-3 text-sm text-emerald-900">
                            <input
                                type="checkbox"
                                className="mt-1"
                                checked={d.blur_photos}
                                onChange={(e) => set("blur_photos", e.target.checked)}
                            />
                            <span>
                                <strong>Pudeur respectée :</strong> flouter mes photos tant que je n&apos;ai pas accepté un contact.
                            </span>
                        </label>
                    </section>
                )}

                {error && (
                    <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
                )}
            </div>

            {/* Boutons */}
            <div className="fixed inset-x-0 bottom-0 bg-white/95 px-4 py-4 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
                <div className="mx-auto flex max-w-md gap-3">
                    {step > 1 && (
                        <button
                            type="button"
                            onClick={back}
                            disabled={pending}
                            className="rounded-xl bg-gray-100 px-5 py-3 font-semibold text-gray-700"
                            aria-label="Retour"
                        >
                            ←
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={next}
                        disabled={!canContinue || pending || busySlot !== null}
                        className="flex-1 rounded-xl bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {pending ? "Enregistrement..." : step === 8 ? "Terminer mon profil" : "Continuer →"}
                    </button>
                </div>
            </div>
        </main>
    );
}