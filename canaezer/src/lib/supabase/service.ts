import { createClient } from "@supabase/supabase-js";

// Client à privilèges complets : uniquement dans des routes serveur sans session utilisateur
// (le webhook de paiement). Il contourne toutes les règles RLS.
export function createServiceClient() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } }
    );
}