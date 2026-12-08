import { signOut } from "@/app/actions/auth";

export default function SuspenduPage() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-gray-900">
            <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
                <div className="text-4xl">⚠️</div>
                <h1 className="mt-3 text-2xl font-bold">Compte suspendu</h1>
                <p className="mt-3 text-sm leading-relaxed text-gray-600">
                    Ton compte a été suspendu suite à un signalement ou au non-respect du règlement. Si tu
                    penses qu&apos;il s&apos;agit d&apos;une erreur, contacte l&apos;équipe CanaEzer.
                </p>
                <form action={signOut} className="mt-6">
                    <button className="rounded-lg bg-gray-800 px-5 py-2 text-white hover:bg-gray-900">
                        Se déconnecter
                    </button>
                </form>
            </div>
        </main>
    );
}