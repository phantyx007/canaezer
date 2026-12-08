/* eslint-disable @next/next/no-img-element */
export default function Avatar({
    url,
    name,
    blur = false,
    className = "h-14 w-14",
}: {
    url?: string | null;
    name: string;
    blur?: boolean;
    className?: string;
}) {
    return (
        <div className={`relative shrink-0 overflow-hidden rounded-full bg-emerald-100 ${className}`}>
            {url ? (
                <img
                    src={url}
                    alt={`Photo de ${name}`}
                    loading="lazy"
                    className={`h-full w-full object-cover ${blur ? "scale-125 blur-md" : ""}`}
                />
            ) : (
                <div className="flex h-full w-full items-center justify-center text-xl">👤</div>
            )}
        </div>
    );
}