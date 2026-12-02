"use client";

import { useAuth } from "@/context/AuthContext";

// Thème des écrans de connexion/inscription de cette app (kit
// d'authentification : CadreAuth, MascotteVivante, DecorAuth…). Chaque app a
// le sien : couleurs, décor animé, accessoire de la mascotte et répliques.

export type ThemeAuth = {
  espace: string;
  slogan: string;
  degrade: string;
  halos: [string, string, string];
  accent: string;
  accentFin: string;
  accentHalo: string;
  accentOmbre: string;
  decor: "constellation" | "etincelles" | "colis" | "route" | "etiquettes" | "engrenages" | "bulles" | "radar";
  posture: "flotte" | "roule";
  accessoire: "aucun" | "engrenage" | "logo" | "radar" | "etoile" | "coeur" | "colis" | "casque";
  logo?: string;
  confettis: string[];
  badge: string;
  repliques: {
    salut: string;
    repos: string;
    telephone: string;
    telephoneOk: string;
    email: string;
    emailOk: string;
    mdp: string;
    erreur: string;
    code: string;
    succes: string;
    nom: string;
  };
};

export const THEME_AUTH: ThemeAuth = {
  "espace": "Revendeur",
  "slogan": "Revends le catalogue Ordi'Space et suis tes commissions en direct.",
  "degrade": "linear-gradient(160deg,#6d28d9 0%,#8b5cf6 40%,#0077ff 100%)",
  "halos": [
    "rgba(196,181,253,0.4)",
    "rgba(56,189,248,0.35)",
    "rgba(255,255,255,0.15)"
  ],
  "accent": "#7c3aed",
  "accentFin": "#0ea5e9",
  "accentHalo": "rgba(124,58,237,0.16)",
  "accentOmbre": "rgba(124,58,237,0.38)",
  "decor": "etiquettes",
  "posture": "flotte",
  "accessoire": "aucun",
  "confettis": [
    "#7c3aed",
    "#c4b5fd",
    "#0ea5e9",
    "#ffffff",
    "#facc15"
  ],
  "badge": "Connexion sécurisée · code WhatsApp",
  "repliques": {
    "telephone": "Ton numéro WhatsApp 📱",
    "telephoneOk": "Parfait, je t'envoie le code 🚀",
    "email": "Ton adresse e-mail 📧",
    "emailOk": "Cet e-mail me va ✅",
    "mdp": "Je ne regarde pas 🙈",
    "code": "Regarde WhatsApp 💬",
    "salut": "Prêt à vendre ? 🏷️",
    "repos": "Des clients t'attendent 🛍️",
    "erreur": "Oups… petit détour 😅",
    "succes": "C'est parti ! 🚀",
    "nom": "Comment tu t'appelles ? ✍️"
  }
};

/** Espace Recruteur (QR Commerces) : bleu Ordi'Space, décor radar. */
export const THEME_RECRUTEUR: ThemeAuth = {
  ...THEME_AUTH,
  espace: "Recruteur",
  slogan: "Recrute des commerces, pose les affiches QR Ordi'Space et suis tes gains.",
  degrade: "linear-gradient(160deg,#0b3b8c 0%,#0077ff 45%,#00bfff 100%)",
  halos: ["rgba(125,211,252,0.4)", "rgba(0,119,255,0.35)", "rgba(255,255,255,0.15)"],
  accent: "#0077ff",
  accentFin: "#00bfff",
  accentHalo: "rgba(0,119,255,0.16)",
  accentOmbre: "rgba(0,119,255,0.38)",
  decor: "radar",
  confettis: ["#0077ff", "#7dd3fc", "#00bfff", "#ffffff", "#facc15"],
  repliques: {
    ...THEME_AUTH.repliques,
    salut: "Prêt à recruter ? 📍",
    repos: "Des commerces t'attendent 🏪",
  },
};

/** Thème de l'espace choisi sur la page de bienvenue (Revendeur ou Recruteur). */
export function useThemeAuth(): ThemeAuth {
  const { espace } = useAuth();
  return espace === "recruteur" ? THEME_RECRUTEUR : THEME_AUTH;
}
