export const OB_COOKIE = "cz_ob";

export const OB_OPTIONS = {
    path: "/",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    // pas de durée : le cookie disparaît à la fermeture du navigateur
};