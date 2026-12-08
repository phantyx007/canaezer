"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { deleteProfilePhoto, uploadProfilePhoto } from "@/lib/photo-upload";

export type Slot = {
    position: number;
    url: string | null;
    status: string | null;
    reason: string | null;
};

const STATUS: Record<string, { label: string; cls: string }> = {
    pending: { label: "En validation", cls: "bg-amber-100 text-amber-800" },
    approved: { label: "Validée", cls: "bg-emerald-100 text-emerald-800" },
    rejected: { label: "Refusée", cls: "bg-red-100 text-red-800" },
};

export default function PhotoManager({
    userId,
    slots,
}: {
    userId: string;
    slots: Slot[];
}) {
    const router = useRouter();
    const [busy, setBusy] = useState<number | null>(null);
    const [error, setError] = useState("");
    const count = slots.filter((s) => s.status !== null).length;

    async function onPick(position: number, file: File | undefined) {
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
        setBusy(position);
        try {
            await uploadProfilePhoto(createClient(), userId, position, file);
            router.refresh();
        } catch {
            setError("Envoi de la photo impossible. Réessaie.");
        } finally {
            setBusy(null);
        }
    }

    async function onRemove(position: number) {
        setError("");
        if (count <= 1) {
            setError("Garde au moins une photo sur ton profil.");
            return;
        }
        if (!window.confirm("Supprimer cette photo ?")) return;
        setBusy(position);
        try {
            await deleteProfilePhoto(createClient(), userId, position);
            router.refresh();
        } catch {
            setError("Suppression impossible. Réessaie.");
        } finally {
            setBusy(null);
        }
    }

    return (
        <div>
            <div className="grid grid-cols-3 gap-3">
                {slots.map((s) => {
                    const st = s.status ? STATUS[s.status] ?? STATUS.pending : null;
                    return (
                        <div key={s.position}>
                            <div className="aspect-[3/4] overflow-hidden rounded-xl bg-emerald-100 ring-1 ring-gray-200">
                                {s.url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={s.url} alt={`Photo ${s.position}`} className="h-full w-full object-cover" />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-3xl text-gray-400">
                                        {s.status ? "🖼️" : "➕"}
                                    </div>
                                )}
                            </div>

                            {st && (
                                <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${st.cls}`}>
                                    {st.label}
                                </span>
                            )}
                            {s.status === "rejected" && s.reason && (
                                <p className="mt-1 text-xs text-red-700">{s.reason}</p>
                            )}

                            <label
                                className={`mt-2 block cursor-pointer rounded-lg bg-emerald-50 px-2 py-1.5 text-center text-xs font-semibold text-emerald-800 hover:bg-emerald-100 ${busy !== null ? "opacity-50" : ""
                                    }`}
                            >
                                {busy === s.position ? "Envoi..." : s.status ? "Remplacer" : "Ajouter"}
                                <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    disabled={busy !== null}
                                    onChange={(e) => {
                                        void onPick(s.position, e.target.files?.[0]);
                                        e.target.value = "";
                                    }}
                                />
                            </label>

                            {s.status && (
                                <button
                                    type="button"
                                    onClick={() => onRemove(s.position)}
                                    disabled={busy !== null}
                                    className="mt-1 w-full text-xs text-gray-500 hover:text-red-600 disabled:opacity-50"
                                >
                                    Supprimer
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>

            {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <p className="mt-3 text-xs text-gray-500">
                Chaque nouvelle photo est vérifiée avant d&apos;être visible. Ton profil apparaît dans Découvrir
                dès qu&apos;une photo est validée.
            </p>
        </div>
    );
}