export default function Logo({ className = "h-9 w-9" }: { className?: string }) {
    return (
        <svg viewBox="0 0 1024 1024" className={className} aria-hidden="true">
            <defs>
                <linearGradient id="cz-bg" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#3b82f6" />
                    <stop offset="1" stopColor="#1e3a8a" />
                </linearGradient>
                <clipPath id="cz-low"><rect x="380" y="624" width="300" height="260" /></clipPath>
            </defs>
            <rect width="1024" height="1024" rx="230" fill="url(#cz-bg)" />
            <rect x="489" y="172" width="46" height="218" rx="23" fill="#fff" />
            <rect x="417" y="243" width="190" height="46" rx="23" fill="#fff" />
            <circle cx="420" cy="624" r="174" fill="none" stroke="#fff" strokeWidth="62" />
            <circle cx="604" cy="624" r="174" fill="none" stroke="#f5c451" strokeWidth="62" />
            <circle cx="420" cy="624" r="174" fill="none" stroke="#fff" strokeWidth="62" clipPath="url(#cz-low)" />
        </svg>
    );
}