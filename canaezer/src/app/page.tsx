import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const urlOk = !!process.env.NEXT_PUBLIC_SUPABASE_URL;
  const keyOk = !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let connexion = "non testée";

  if (urlOk && keyOk) {
    const supabase = await createClient();
    const { error } = await supabase.auth.getSession();
    connexion = error ? "erreur : " + error.message : "OK";
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-8">
      <h1 className="text-4xl font-bold">CanaEzer</h1>
      <p>URL : {urlOk ? "trouvée" : "manquante"}</p>
      <p>Clé : {keyOk ? "trouvée" : "manquante"}</p>
      <p>Connexion Supabase : {connexion}</p>
    </main>
  );
}