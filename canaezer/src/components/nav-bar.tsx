"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/actions/auth";

type LinkDef = {
    href: string;
    label: string;
    icon: string;
    badge?: "requests" | "messages" | "admin";
};

const BASE: LinkDef[] = [
    { href: "/tableau-de-bord", label: "Accueil", icon: "🏠" },
    { href: "/decouvrir", label: "Découvrir", icon: "🧭" },
    { href: "/visiteurs", label: "Visiteurs", icon: "👁️" },
    { href: "/favoris", label: "Favoris", icon: "⭐" },
    { href: "/demandes", label: "Demandes", icon: "💌", badge: "requests" },
    { href: "/messages", label: "Messages", icon: "💬", badge: "messages" },
    { href: "/mon-profil", label: "Profil", icon: "👤" },
];

const ADMIN: LinkDef = { href: "/admin", label: "Admin", icon: "🛡️", badge: "admin" };

function Badge({ n }: { n: number }) {
    if (n <= 0) return null;
    return (
        <span className="ml-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-[18px] text-white">
            {n > 9 ? "9+" : n}
        </span>
    );
}

export default function NavBar({
    firstName,
    pendingRequests,
    unreadMessages,
    unreadNotifications,
    isAdmin,
    adminTodo,
}: {
    firstName: string;
    pendingRequests: number;
    unreadMessages: number;
    unreadNotifications: number;
    isAdmin: boolean;
    adminTodo: number;
}) {
    const pathname = usePathname();
    const links = isAdmin ? [...BASE, ADMIN] : BASE;
    const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
    const count = (l: LinkDef) =>
        l.badge === "requests"
            ? pendingRequests
            : l.badge === "messages"
                ? unreadMessages
                : l.badge === "admin"
                    ? adminTodo
                    : 0;

    return (
        <>
            <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
                    <Link href="/tableau-de-bord" className="text-xl font-bold text-emerald-800">
                        CanaEzer
                    </Link>

                    <nav className="hidden items-center lg:flex">
                        {links.map((l) => (
                            <Link
                                key={l.href}
                                href={l.href}
                                className={`flex items-center rounded-lg px-2 py-2 text-sm font-medium transition ${active(l.href)
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "text-gray-600 hover:bg-gray-100"
                                    }`}
                            >
                                {l.label}
                                <Badge n={count(l)} />
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        <Link
                            href="/premium"
                            className={`rounded-lg px-2 py-1.5 text-sm font-semibold text-amber-700 ${active("/premium") ? "bg-amber-100" : "hover:bg-amber-50"}`}
                        >
                            👑 Premium
                        </Link>
                        <Link href="/notifications" aria-label="Notifications" className="flex items-center rounded-lg px-2 py-1.5 hover:bg-gray-100">
                            🔔
                            <Badge n={pathname === "/notifications" ? 0 : unreadNotifications} />
                        </Link>
                        <span className="hidden text-sm text-gray-600 sm:inline lg:hidden">{firstName}</span>
                        <form action={signOut}>
                            <button className="rounded-lg px-2 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100">
                                Déconnexion
                            </button>
                        </form>
                    </div>
                </div>
            </header>

            <nav
                className={`fixed inset-x-0 bottom-0 z-20 grid border-t border-gray-200 bg-white lg:hidden ${isAdmin ? "grid-cols-8" : "grid-cols-7"
                    }`}
            >
                {links.map((l) => (
                    <Link
                        key={l.href}
                        href={l.href}
                        className={`relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${active(l.href) ? "text-emerald-700" : "text-gray-500"
                            }`}
                    >
                        <span className="relative text-lg">
                            {l.icon}
                            {count(l) > 0 && (
                                <span className="absolute -right-2 -top-1 min-w-[16px] rounded-full bg-red-500 px-1 text-center text-[9px] font-bold leading-4 text-white">
                                    {count(l) > 9 ? "9+" : count(l)}
                                </span>
                            )}
                        </span>
                        {l.label}
                    </Link>
                ))}
            </nav>
        </>
    );
}