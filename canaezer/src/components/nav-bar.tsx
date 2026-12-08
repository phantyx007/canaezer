"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/actions/auth";

const LINKS = [
    { href: "/tableau-de-bord", label: "Accueil", icon: "🏠" },
    { href: "/decouvrir", label: "Découvrir", icon: "🧭" },
    { href: "/mon-profil", label: "Mon profil", icon: "👤" },
];

export default function NavBar({ firstName }: { firstName: string }) {
    const pathname = usePathname();
    const active = (href: string) =>
        pathname === href || pathname.startsWith(href + "/");

    return (
        <>
            <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
                    <Link href="/tableau-de-bord" className="text-xl font-bold text-emerald-800">
                        CanaEzer
                    </Link>

                    <nav className="hidden items-center gap-1 md:flex">
                        {LINKS.map((l) => (
                            <Link
                                key={l.href}
                                href={l.href}
                                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${active(l.href)
                                        ? "bg-emerald-100 text-emerald-800"
                                        : "text-gray-600 hover:bg-gray-100"
                                    }`}
                            >
                                {l.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center gap-3">
                        <span className="hidden text-sm text-gray-600 sm:inline">{firstName}</span>
                        <form action={signOut}>
                            <button className="rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100">
                                Déconnexion
                            </button>
                        </form>
                    </div>
                </div>
            </header>

            <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-gray-200 bg-white md:hidden">
                {LINKS.map((l) => (
                    <Link
                        key={l.href}
                        href={l.href}
                        className={`flex flex-col items-center gap-0.5 py-2 text-xs font-medium ${active(l.href) ? "text-emerald-700" : "text-gray-500"
                            }`}
                    >
                        <span className="text-lg">{l.icon}</span>
                        {l.label}
                    </Link>
                ))}
            </nav>
        </>
    );
}