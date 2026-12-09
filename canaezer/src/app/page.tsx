import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Logo from "@/components/logo";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/tableau-de-bord");

  return (
    <main className="min-h-screen bg-gradient-to-b from-emerald-50 to-white text-gray-900">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <span className="flex items-center gap-2 text-xl font-bold text-emerald-800">
          <Logo />
          CanaEzer
        </span>
        <Link href="/connexion" className="rounded-lg px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100">
          Se connecter
        </Link>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
          Rencontres chrétiennes sérieuses
        </p>
        <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">
          Une relation qui se construit dans la foi.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-gray-600">
          Ici, on parle mariage. Des profils de chrétiens qui savent ce qu&apos;ils
          cherchent, dans un cadre respectueux.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/inscription" className="rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white hover:bg-emerald-800">
            Créer mon compte
          </Link>
          <Link href="/connexion" className="rounded-xl bg-white px-6 py-3 font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50">
            J&apos;ai déjà un compte
          </Link>
        </div>

        <div className="mt-14 grid gap-4 text-left sm:grid-cols-3">
          {[
            ["✝️", "Une foi partagée", "Confession, pratique, valeurs : tu cherches quelqu'un qui te ressemble."],
            ["📷", "Photos validées", "Un profil n'apparaît qu'une fois ses photos validées."],
            ["🛡️", "Pudeur respectée", "Tu peux flouter tes photos et rester maître de qui te voit."],
          ].map(([icon, title, text]) => (
            <div key={title} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
              <div className="text-2xl">{icon}</div>
              <h2 className="mt-2 font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-gray-600">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}