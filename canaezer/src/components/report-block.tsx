"use client";

import { useState, useTransition } from "react";
import { blockUser, reportUser, type SafetyResult } from "@/app/actions/safety";
import { REPORT_REASONS } from "@/lib/moderation";

export default function ReportBlock({
    targetId,
    firstName,
}: {
    targetId: string;
    firstName: string;
}) {
    const [mode, setMode] = useState<"report" | "block" | null>(null);
    const [reason, setReason] = useState("");
    const [details, setDetails] = useState("");
    const [result, setResult] = useState<SafetyResult | null>(null);
    const [pending, start] = useTransition();

    function toggle(next: "report" | "block") {
        setResult(null);
        setMode(mode === next ? null : next);
    }

    function doBlock() {
        start(async () => {
            const r = await blockUser(targetId);
            if (r && !r.ok) setResult(r);
        });
    }

    function doReport() {
        start(async () => {
            const r = await reportUser(targetId, reason, details);
            setResult(r);
            if (r.ok) {
                setMode(null);
                setReason("");
                setDetails("");
            }
        });
    }

    return (
        <div className="mt-6">
            <div className="flex gap-5 text-xs text-gray-500">
                <button type="button" onClick={() => toggle("report")} className="hover:text-red-600">
                    ⚠️ Signaler
                </button>
                <button type="button" onClick={() => toggle("block")} className="hover:text-red-600">
                    🚫 Bloquer
                </button>
            </div>

            {mode === "report" && (
                <div className="mt-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
                    <p className="text-sm font-semibold">Signaler {firstName}</p>
                    <select
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        className="mt-3 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
                    >
                        <option value="">Choisis un motif</option>
                        {REPORT_REASONS.map((r) => (
                            <option key={r.value} value={r.value}>
                                {r.label}
                            </option>
                        ))}
                    </select>
                    <textarea
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        maxLength={1000}
                        rows={3}
                        placeholder="Précisions (facultatif)"
                        className="mt-3 w-full rounded-lg border border-gray-300 bg-white p-3 text-sm text-gray-900"
                    />
                    <button
                        type="button"
                        onClick={doReport}
                        disabled={pending || reason === ""}
                        className="mt-3 w-full rounded-xl bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                        {pending ? "Envoi..." : "Envoyer le signalement"}
                    </button>
                </div>
            )}

            {mode === "block" && (
                <div className="mt-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
                    <p className="text-sm font-semibold">Bloquer {firstName} ?</p>
                    <p className="mt-1 text-xs text-gray-600">
                        Vous ne vous verrez plus et ne pourrez plus vous écrire. Tu pourras débloquer cette
                        personne dans Paramètres.
                    </p>
                    <div className="mt-3 flex gap-2">
                        <button
                            type="button"
                            onClick={doBlock}
                            disabled={pending}
                            className="flex-1 rounded-xl bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                            {pending ? "Blocage..." : "Oui, bloquer"}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode(null)}
                            className="flex-1 rounded-xl bg-gray-100 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200"
                        >
                            Annuler
                        </button>
                    </div>
                </div>
            )}

            {result && (
                <p
                    className={`mt-3 rounded-lg p-3 text-sm ${result.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
                        }`}
                >
                    {result.message}
                </p>
            )}
        </div>
    );
}