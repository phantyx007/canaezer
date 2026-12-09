"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUp, type FormState } from "@/app/actions/auth";
import Logo from "@/components/logo";

const initialState: FormState = {};
const LINK = "font-semibold text-emerald-700 underline";

export default function InscriptionPage() {
    const [state, formAction, pending] = useActionState(signUp, initialState);

    return (
        <main className="flex min-h-screen items-center justify-center bg-emerald-50 p-6 text-gray-900">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
                <Link href="/" className="mx-auto mb-4 block w-fit">
                    <Logo className="h-14 w-14" />
                </Link>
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
                            autoComplete="username"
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
                        <input type="checkbox" name="terms" required className="mt-1" />
                        <span>
                            J&apos;ai <strong>lu et j&apos;accepte les{" "}
                                <Link href="/conditions" target="_blank" className={LINK}>
                                    conditions d&apos;utilisation
                                </Link></strong>. J&apos;ai 18 ans ou plus et je cherche sincèrement une relation
                            sérieuse en vue du mariage.
                        </span>
                    </label>

                    <label className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm">
                        <input type="checkbox" name="privacy" required className="mt-1" />
                        <span>
                            J&apos;ai lu la{" "}
                            <Link href="/confidentialite" target="_blank" className={LINK}>
                                politique de confidentialité
                            </Link>{" "}
                            et j&apos;accepte que mes données, y compris ma confession et ma pratique
                            religieuse, soient utilisées pour faire fonctionner le service.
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