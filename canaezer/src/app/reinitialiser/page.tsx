"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updatePassword, type FormState } from "@/app/actions/auth";
import Logo from "@/components/logo";

const initialState: FormState = {};
const INPUT = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-emerald-600 focus:outline-none";

export default function ReinitialiserPage() {
    const [state, formAction, pending] = useActionState(updatePassword, initialState);

    return (
        <main className="flex min-h-screen items-center justify-center bg-emerald-50 p-6 text-gray-900">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
                <div className="mx-auto mb-4 w-fit"><Logo className="h-14 w-14" /></div>
                <h1 className="text-center text-2xl font-bold text-emerald-800">Nouveau mot de passe</h1>

                <form action={formAction} className="mt-6 space-y-4">
                    <div>
                        <label htmlFor="password" className="mb-1 block text-sm font-medium">
                            Nouveau mot de passe (8 caractères minimum)
                        </label>
                        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={INPUT} />
                    </div>
                    <div>
                        <label htmlFor="confirm" className="mb-1 block text-sm font-medium">Confirme le mot de passe</label>
                        <input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className={INPUT} />
                    </div>

                    {state.error && (
                        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                            {state.error}{" "}
                            {state.error.includes("expiré") && (
                                <Link href="/mot-de-passe-oublie" className="font-semibold underline">Nouveau lien</Link>
                            )}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={pending}
                        className="w-full rounded-lg bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                        {pending ? "Enregistrement..." : "Changer mon mot de passe"}
                    </button>
                </form>
            </div>
        </main>
    );
}