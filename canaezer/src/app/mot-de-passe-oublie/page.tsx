"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { requestPasswordReset, type FormState } from "@/app/actions/auth";
import Logo from "@/components/logo";

export default function MotDePasseOubliePage() {
    const [result, setResult] = useState<FormState | null>(null);
    const [pending, startTransition] = useTransition();

    function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        setResult(null);

        startTransition(async () => {
            try {
                setResult(await requestPasswordReset({}, formData));
            } catch {
                setResult({ error: "Impossible de joindre le serveur. Réessaie dans un instant." });
            }
        });
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-emerald-50 p-6 text-gray-900">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
                <Link href="/" className="mx-auto mb-4 block w-fit"><Logo className="h-14 w-14" /></Link>
                <h1 className="text-center text-2xl font-bold text-emerald-800">Mot de passe oublié</h1>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Entre ton adresse email : nous t&apos;envoyons un lien pour choisir un nouveau mot de passe.
                </p>

                <form onSubmit={onSubmit} className="mt-6 space-y-4">
                    <div>
                        <label htmlFor="email" className="mb-1 block text-sm font-medium">Email</label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            autoComplete="username"
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-emerald-600 focus:outline-none"
                        />
                    </div>

                    {pending && (
                        <p className="rounded-lg bg-gray-100 p-3 text-sm text-gray-700">⏳ Envoi en cours…</p>
                    )}
                    {result?.error && (
                        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{result.error}</p>
                    )}
                    {result?.success && (
                        <p className="rounded-lg bg-emerald-100 p-3 text-sm text-emerald-800">✅ {result.success}</p>
                    )}

                    <button
                        type="submit"
                        disabled={pending}
                        className="w-full rounded-lg bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                        {pending ? "Envoi..." : "Envoyer le lien"}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm">
                    <Link href="/connexion" className="font-semibold text-emerald-700">← Retour à la connexion</Link>
                </p>
            </div>
        </main>
    );
}