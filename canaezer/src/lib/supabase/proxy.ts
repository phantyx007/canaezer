import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PREFIXES = [
    "/connexion",
    "/inscription",
    "/auth",
    "/conditions",
    "/confidentialite",
    "/mot-de-passe-oublie",
];

export async function updateSession(request: NextRequest) {
    let response = NextResponse.next({ request });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) =>
                        request.cookies.set(name, value)
                    );
                    response = NextResponse.next({ request });
                    cookiesToSet.forEach(({ name, value, options }) =>
                        response.cookies.set(name, value, options)
                    );
                },
            },
        }
    );

    const {
        data: { user },
    } = await supabase.auth.getUser();

    const path = request.nextUrl.pathname;
    const isPublic =
        path === "/" || PUBLIC_PREFIXES.some((p) => path.startsWith(p));
    const isAuthPage = path === "/connexion" || path === "/inscription";

    const redirectTo = (target: string) => {
        const url = request.nextUrl.clone();
        url.pathname = target;
        url.search = "";
        const redirect = NextResponse.redirect(url);
        response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
        return redirect;
    };

    if (!user && !isPublic) return redirectTo("/connexion");
    if (user && isAuthPage) return redirectTo("/tableau-de-bord");

    return response;
}