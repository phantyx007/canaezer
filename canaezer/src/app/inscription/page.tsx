"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUp, type FormState } from "@/app/actions/auth";

const initialState: FormState = {};

export default function InscriptionPage() {
    const [state, formAction, pending] = useActionState(signUp, initialState);

    return (
        <main className="flex min-h-screen items-center justify-center bg-emerald-50 p-6 text-gray-900">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
                <h1 className="text-center text-3xl font-bold text-emerald-800">
                    Bienvenue sur CanaEzer
                </h1>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Crée ton compte pour commencer ta recherche, dans la foi et le respect.
                </p>

                <form action={formAction} className="mt-6 space-y-4">
                    <div>
                        <label htmlFor="email" className="mb-1 block text-sm font-medium">
                            Email
                        </label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            autoComplete="email"
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-emerald-600 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="password" className="mb-1 block text-sm font-medium">
                            Mot de passe (8 caractères minimum)
                        </label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            required
                            minLength={8}
                            autoComplete="new-password"
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-emerald-600 focus:outline-none"
                        />
                    </div>

                    <label className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm">
                        <input type="checkbox" name="terms" className="mt-1" />
                        <span>
                            Je cherche sincèrement une relation sérieuse en vue du mariage, et
                            j&apos;accepte le règlement et la politique de confidentialité.
                        </span>
                    </label>

                    {state.error && (
                        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                            {state.error}
                        </p>
                    )}
                    {state.success && (
                        <p className="rounded-lg bg-emerald-100 p-3 text-sm text-emerald-800">
                            {state.success}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={pending}
                        className="w-full rounded-lg bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                        {pending ? "Création..." : "Créer mon compte"}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-gray-600">
                    Déjà un compte ?{" "}
                    <Link href="/connexion" className="font-semibold text-emerald-700">
                        Se connecter
                    </Link>
                </p>
            </div>
        </main>
    );
}