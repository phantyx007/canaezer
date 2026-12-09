import { FaTiktok, FaInstagram, FaFacebook, FaYoutube, FaWhatsapp } from "react-icons/fa6";
import { Church, Search } from "lucide-react";

const ICONS: Record<string, { Icon: React.ComponentType<{ size?: number; color?: string }>; color: string }> = {
    tiktok: { Icon: FaTiktok, color: "#010101" },
    instagram: { Icon: FaInstagram, color: "#E4405F" },
    facebook: { Icon: FaFacebook, color: "#1877F2" },
    youtube: { Icon: FaYoutube, color: "#FF0000" },
    whatsapp: { Icon: FaWhatsapp, color: "#25D366" },
    eglise: { Icon: Church, color: "#1D4ED8" },
    autre: { Icon: Search, color: "#6B7280" },
};

export default function BrandIcon({ name }: { name: string }) {
    const item = ICONS[name];
    if (!item) return null;
    return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-gray-200">
            <item.Icon size={18} color={item.color} />
        </span>
    );
}