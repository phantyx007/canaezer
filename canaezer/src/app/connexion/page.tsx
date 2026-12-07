import LoginForm from "./login-form";

export default async function ConnexionPage({
    searchParams,
}: {
    searchParams: Promise<{ erreur?: string }>;
}) {
    const { erreur } = await searchParams;

    return (
        <main className="flex min-h-screen items-center justify-center bg-emerald-50 p-6 text-gray-900">
            <LoginForm lienInvalide={erreur === "lien"} />
        </main>
    );
}