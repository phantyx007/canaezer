"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutGrid, Compass, Eye, Star, UserPlus, MessageCircle, Bell,
    Rocket, Crown, User, ChevronDown, Send, LogOut, ShieldCheck,
    Settings, Camera, HelpCircle,
} from "lucide-react";
import { signOut } from "@/app/actions/auth";
import Logo from "@/components/logo";

type LinkDef = {
    href: string;
    label: string;
    Icon: typeof Eye;
    badge?: "requests" | "messages" | "admin" | "notifs";
};

const MAIN: LinkDef[] = [
    { href: "/tableau-de-bord", label: "Accueil", Icon: LayoutGrid },
    { href: "/decouvrir", label: "Découvrir", Icon: Compass },
    { href: "/visiteurs", label: "Visiteurs", Icon: Eye },
    { href: "/favoris", label: "Favoris", Icon: Star },
    { href: "/demandes", label: "Demandes", Icon: UserPlus, badge: "requests" },
];
const MESSAGES: LinkDef = { href: "/messages", label: "Messages", Icon: MessageCircle, badge: "messages" };
const NOTIFS: LinkDef = { href: "/notifications", label: "Notifications", Icon: Bell, badge: "notifs" };
const BOOST: LinkDef = { href: "/boost", label: "Boost", Icon: Rocket };
const PREMIUM: LinkDef = { href: "/premium", label: "Premium", Icon: Crown };
const ADMIN: LinkDef = { href: "/admin", label: "Admin", Icon: ShieldCheck, badge: "admin" };

export default function NavBar({
    firstName,
    pendingRequests,
    unreadMessages,
    unreadNotifications,
    isAdmin,
    adminTodo,
    quotaLeft,
    quotaLimit,
    isPremium,
}: {
    firstName: string;
    pendingRequests: number;
    unreadMessages: number;
    unreadNotifications: number;
    isAdmin: boolean;
    adminTodo: number;
    quotaLeft: number | null;
    quotaLimit: number;
    isPremium: boolean;
}) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
    const count = (l: LinkDef) =>
        l.badge === "requests" ? pendingRequests
            : l.badge === "messages" ? unreadMessages
                : l.badge === "notifs" ? (pathname === "/notifications" ? 0 : unreadNotifications)
                    : l.badge === "admin" ? adminTodo : 0;

    // compact = icône seule sur téléphone, avec le texte dès que la place le permet
    const Item = ({ l, tone = "", compact = false }: { l: LinkDef; tone?: string; compact?: boolean }) => {
        const n = count(l);
        return (
            <Link
                href={l.href}
                aria-label={l.label}
                className={`relative flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition ${compact ? "min-w-[40px] sm:min-w-[64px]" : "min-w-[64px]"
                    } ${active(l.href) ? "bg-emerald-50 text-emerald-700" : tone || "text-gray-600 hover:bg-gray-50"}`}
            >
                <l.Icon size={20} />
                <span className={compact ? "hidden sm:inline" : ""}>{l.label}</span>
                {l.href === "/visiteurs" && !isPremium && (
                    <span className="absolute right-1.5 top-0.5 rounded-full bg-amber-400 p-0.5 text-white">
                        <Crown size={10} />
                    </span>
                )}
                {n > 0 && (
                    <span className="absolute right-1 top-0.5 min-w-[16px] rounded-full bg-red-500 px-1 text-center text-[9px] font-bold leading-4 text-white">
                        {n > 9 ? "9+" : n}
                    </span>
                )}
            </Link>
        );
    };

    const menuLink = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50";
    const close = () => setOpen(false);

    return (
        <>
            <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-1 px-3 sm:px-4">
                    <Link href="/tableau-de-bord" className="flex shrink-0 items-center gap-2 text-xl font-bold text-emerald-800">
                        <Logo />
                        <span className="hidden min-[420px]:inline">CanaEzer</span>
                    </Link>

                    <nav className="hidden items-center gap-1 lg:flex">
                        {MAIN.map((l) => <Item key={l.href} l={l} />)}
                        <Item l={PREMIUM} tone="text-amber-600 hover:bg-amber-50" />
                        {isAdmin && <Item l={ADMIN} />}
                    </nav>

                    <div className="flex items-center gap-0.5">
                        <span className="lg:hidden">
                            <Item l={PREMIUM} tone="text-amber-600 hover:bg-amber-50" compact />
                        </span>
                        <Item l={BOOST} tone="text-emerald-700 hover:bg-emerald-50" compact />
                        <span className="hidden sm:block"><Item l={MESSAGES} /></span>
                        <Item l={NOTIFS} compact />

                        <div className="relative ml-1 border-l border-gray-200 pl-2">
                            <button
                                onClick={() => setOpen(!open)}
                                aria-label="Mon compte"
                                className="flex items-center gap-1 rounded-xl border border-gray-200 px-2 py-1.5"
                            >
                                <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600"><User size={18} /></span>
                                <ChevronDown size={16} className="text-gray-500" />
                            </button>

                            {open && (
                                <>
                                    <button aria-label="Fermer" className="fixed inset-0 z-10 cursor-default" onClick={close} />
                                    <div className="absolute right-0 z-20 mt-2 w-64 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-gray-200">
                                        <p className="px-3 py-2 font-semibold">{firstName}</p>
                                        <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                                            <span className="flex items-center gap-2"><Send size={16} /> Demandes restantes</span>
                                            <span>{quotaLeft === null ? "∞" : `${quotaLeft}/${quotaLimit}`}</span>
                                        </div>
                                        <Link href="/mon-profil" onClick={close} className={menuLink}><User size={18} /> Mon profil</Link>
                                        <Link href="/parametres" onClick={close} className={menuLink}><Settings size={18} /> Paramètres</Link>
                                        <Link href="/parametres" onClick={close} className={menuLink}><Camera size={18} /> Flouter mes photos</Link>
                                        <Link href="/messages" onClick={close} className={`${menuLink} sm:hidden`}><MessageCircle size={18} /> Messages</Link>
                                        <div className="mt-1 border-t border-gray-100 pt-1">
                                            <Link href="/aide" onClick={close} className={menuLink}><HelpCircle size={18} /> Aide &amp; FAQ</Link>
                                            <form action={signOut}>
                                                <button className={`${menuLink} w-full text-red-600`}><LogOut size={18} /> Déconnexion</button>
                                            </form>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            <nav className={`fixed inset-x-0 bottom-0 z-20 grid border-t border-gray-200 bg-white lg:hidden ${isAdmin ? "grid-cols-7" : "grid-cols-6"}`}>
                {[...MAIN, MESSAGES, ...(isAdmin ? [ADMIN] : [])].map((l) => {
                    const n = count(l);
                    return (
                        <Link
                            key={l.href}
                            href={l.href}
                            className={`relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${active(l.href) ? "text-emerald-700" : "text-gray-500"}`}
                        >
                            <l.Icon size={20} />
                            {l.label}
                            {l.href === "/visiteurs" && !isPremium && (
                                <span className="absolute right-3 top-1 rounded-full bg-amber-400 p-0.5 text-white">
                                    <Crown size={10} />
                                </span>
                            )}
                            {n > 0 && (
                                <span className="absolute right-3 top-1 min-w-[16px] rounded-full bg-red-500 px-1 text-center text-[9px] font-bold leading-4 text-white">
                                    {n > 9 ? "9+" : n}
                                </span>
                            )}
                        </Link>
                    );
                })}
            </nav>
        </>
    );
}