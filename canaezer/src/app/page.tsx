import Link from "next/link";
import { redirect } from "next/navigation";
import { UserPlus, Search, MessageCircle, ShieldCheck, Camera, Heart, Check, Crown } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import Logo from "@/components/logo";

const STEPS = [
  { Icon: UserPlus, title: "Crée ton profil", text: "Ta foi, ta vision du mariage, tes photos. Cela prend quelques minutes." },
  { Icon: Search, title: "Découvre des profils", text: "Des chrétiens qui cherchent comme toi une relation sérieuse." },
  { Icon: MessageCircle, title: "Échange avec respect", text: "Envoie une demande. Si elle est acceptée, la discussion s'ouvre." },
];

const TRUST = [
  { Icon: Camera, title: "Photos validées", text: "Un profil n'apparaît qu'une fois sa photo vérifiée par notre équipe." },
  { Icon: ShieldCheck, title: "Pudeur respectée", text: "Tu peux flouter tes photos : elles ne sont visibles qu'une fois en contact." },
  { Icon: Heart, title: "Vision du mariage", text: "Confession, pratique, valeurs : tu cherches quelqu'un qui te ressemble." },
];

const PLANS = [
  ["15 jours", "3 000", "6 000"],
  ["1 mois", "5 000", "5 000"],
  ["3 mois", "10 000", "3 333"],
  ["6 mois", "15 000", "2 500"],
];

const FAQ = [
  ["C'est gratuit ?", "L'inscription est gratuite, avec 5 demandes de contact par jour et un boost offert. Premium débloque les demandes illimitées."],
  ["Qui peut s'inscrire ?", "Les personnes majeures qui souhaitent construire une relation sérieuse en vue du mariage."],
  ["Mes photos sont-elles protégées ?", "Oui. Elles sont vérifiées avant publication, et tu peux les flouter jusqu'à ce que tu sois en contact."],
  ["Comment payer Premium ?", "Par Mobile Money. Aucun abonnement automatique : tu choisis une durée, et c'est tout."],
];

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/tableau-de-bord");

  return (
    <main className="min-h-screen bg-white text-gray-900">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <span className="flex items-center gap-2 text-xl font-bold text-emerald-800">
          <Logo />
          CanaEzer
        </span>
        <Link href="/connexion" className="rounded-lg px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
          Se connecter
        </Link>
      </header>

      {/* Une phrase (produit + bénéfice) et un bouton d'action */}
      <section className="bg-gradient-to-b from-emerald-50 to-white">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
            Rencontres chrétiennes sérieuses
          </p>
          <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">
            Trouve la personne avec qui bâtir ton foyer, dans la foi.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-gray-600">
            Des profils de chrétiens qui savent ce qu&apos;ils cherchent, dans un cadre respectueux.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/inscription" className="rounded-xl bg-emerald-700 px-8 py-3.5 text-lg font-semibold text-white shadow hover:bg-emerald-800">
              Créer mon compte gratuitement
            </Link>
            <Link href="/connexion" className="rounded-xl bg-white px-6 py-3.5 font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50">
              J&apos;ai déjà un compte
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold">Comment ça marche</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {STEPS.map(({ Icon, title, text }, i) => (
            <div key={title} className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-gray-200">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Icon size={24} />
              </span>
              <p className="mt-3 text-xs font-semibold text-emerald-700">Étape {i + 1}</p>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-gray-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50">
        <div className="mx-auto max-w-5xl px-4 py-16">
          <h2 className="text-center text-2xl font-bold">Un cadre pensé pour la confiance</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {TRUST.map(({ Icon, title, text }) => (
              <div key={title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Icon size={22} />
                </span>
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Des paliers avec limites, jamais tout en illimité */}
      <section className="mx-auto max-w-4xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold">Simple et transparent</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-6 ring-1 ring-gray-200">
            <h3 className="text-lg font-bold">Gratuit</h3>
            <p className="text-3xl font-bold">0 <span className="text-base font-normal text-gray-500">FCFA</span></p>
            <ul className="mt-4 space-y-2 text-sm text-gray-700">
              {["Créer ton profil et découvrir les membres", "5 demandes de contact par jour", "1 boost offert", "Messagerie après acceptation"].map((t) => (
                <li key={t} className="flex gap-2"><Check size={18} className="shrink-0 text-emerald-600" />{t}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-amber-50 p-6 ring-2 ring-amber-300">
            <h3 className="flex items-center gap-2 text-lg font-bold"><Crown size={20} className="text-amber-600" /> Premium</h3>
            <p className="text-3xl font-bold">dès 2 500 <span className="text-base font-normal text-gray-500">FCFA / mois</span></p>
            <ul className="mt-4 space-y-2 text-sm text-gray-700">
              {["Demandes de contact illimitées", "Voir qui a visité ton profil", "Badge Premium et boosts inclus"].map((t) => (
                <li key={t} className="flex gap-2"><Check size={18} className="shrink-0 text-amber-600" />{t}</li>
              ))}
            </ul>
            <div className="mt-5 grid grid-cols-2 gap-2 text-center text-xs">
              {PLANS.map(([label, price, perMonth]) => (
                <div key={label} className="rounded-lg bg-white p-2 ring-1 ring-amber-200">
                  <p className="font-semibold">{label}</p>
                  <p className="font-bold">{price} FCFA</p>
                  <p className="text-gray-500">{perMonth} / mois</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-2xl px-4 pb-16">
        <h2 className="text-center text-2xl font-bold">Questions fréquentes</h2>
        <div className="mt-6 space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="rounded-2xl bg-white p-4 ring-1 ring-gray-200">
              <summary className="cursor-pointer font-semibold">{q}</summary>
              <p className="mt-2 text-sm text-gray-600">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="bg-emerald-700 px-4 py-14 text-center text-white">
        <h2 className="text-2xl font-bold">Prêt(e) à faire le premier pas ?</h2>
        <Link href="/inscription" className="mt-6 inline-block rounded-xl bg-white px-8 py-3.5 text-lg font-semibold text-emerald-800 hover:bg-emerald-50">
          Créer mon compte gratuitement
        </Link>
      </section>

      <footer className="px-4 py-8 text-center text-sm text-gray-500">
        <div className="flex justify-center gap-4">
          <Link href="/conditions" className="hover:underline">Conditions d&apos;utilisation</Link>
          <Link href="/confidentialite" className="hover:underline">Confidentialité</Link>
        </div>
        <p className="mt-3">© {new Date().getFullYear()} CanaEzer</p>
      </footer>
    </main>
  );
}