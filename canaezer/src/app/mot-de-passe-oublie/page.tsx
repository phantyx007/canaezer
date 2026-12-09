"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, type FormState } from "@/app/actions/auth";
import Logo from "@/components/logo";

const initialState: FormState = {};

export default function MotDePasseOubliePage() {
    const [state, formAction, pending] = useActionState(requestPasswordReset, initialState);

    return (
        <main className="flex min-h-screen items-center justify-center bg-emerald-50 p-6 text-gray-900">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
                <Link href="/" className="mx-auto mb-4 block w-fit"><Logo className="h-14 w-14" /></Link>
                <h1 className="text-center text-2xl font-bold text-emerald-800">Mot de passe oublié</h1>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Entre ton adresse email : nous t&apos;envoyons un lien pour choisir un nouveau mot de passe.
                </p>

                <form action={formAction} className="mt-6 space-y-4">
                    <div>
                        <label htmlFor="email" className="mb-1 block text-sm font-medium">Email</label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            autoComplete="email"
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-emerald-600 focus:outline-none"
                        />
                    </div>

                    {state.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
                    {state.success && <p className="rounded-lg bg-emerald-100 p-3 text-sm text-emerald-800">{state.success}</p>}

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