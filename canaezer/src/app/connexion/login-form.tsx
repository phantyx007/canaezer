"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, type FormState } from "@/app/actions/auth";

const initialState: FormState = {};

export default function LoginForm({ lienInvalide }: { lienInvalide: boolean }) {
    const [state, formAction, pending] = useActionState(signIn, initialState);

    return (
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
            <h1 className="text-center text-3xl font-bold text-emerald-800">
                Content de te revoir
            </h1>

            {lienInvalide && (
                <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                    Ce lien de confirmation est invalide ou expiré. Reconnecte-toi ou
                    recrée ton compte.
                </p>
            )}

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
                        Mot de passe
                    </label>
                    <input
                        id="password"
                        name="password"
                        type="password"
                        required
                        autoComplete="current-password"
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-emerald-600 focus:outline-none"
                    />
                </div>
                <p className="text-right text-sm">
                    <Link href="/mot-de-passe-oublie" className="font-semibold text-emerald-700">
                        Mot de passe oublié ?
                    </Link>
                </p>
                {state.error && (
                    <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {state.error}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={pending}
                    className="w-full rounded-lg bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                    {pending ? "Connexion..." : "Se connecter"}
                </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-600">
                Pas encore de compte ?{" "}
                <Link href="/inscription" className="font-semibold text-emerald-700">
                    S&apos;inscrire
                </Link>
            </p>
        </div>
    );
}