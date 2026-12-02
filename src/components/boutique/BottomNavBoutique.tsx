"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GridIcon, HomeIcon, UserIcon } from "@/components/icons";
import type { ComponentType, SVGProps } from "react";

const ONGLETS = [
  { href: "/boutique", label: "Accueil", icone: HomeIcon },
  { href: "/boutique/categorie", label: "Catégorie", icone: GridIcon },
  { href: "/boutique/ventes", label: "Ventes", icone: GridIcon },
  { href: "/boutique/profil", label: "Profil", icone: UserIcon },
] as const;

/** Accueil : uniquement /boutique ; les autres onglets restent actifs dans leurs sous-pages (ex. détail d'un lien de vente). */
function estActif(href: string, pathname: string): boolean {
  return href === "/boutique" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function Onglet({ href, label, icone: Icone, actif }: { href: string; label: string; icone: ComponentType<SVGProps<SVGSVGElement>>; actif: boolean }) {
  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      className="group relative flex flex-1 items-center justify-center py-1.5 [-webkit-tap-highlight-color:transparent]"
    >
      {/* Onglet actif : pastille bleu clair avec ombre et halo bleus (même style
          que l'app Commercial) ; à l'appui la pastille se resserre légèrement.
          Onglets inactifs : icône et libellé bien noirs. */}
      <span
        className={`flex flex-col items-center gap-1 rounded-2xl px-4 py-1.5 transition-all duration-300 ease-out group-active:scale-90 ${
          actif ? "bg-[#C2DCFF]" : "bg-transparent"
        }`}
        style={{
          boxShadow: actif
            ? "0px 6px 18px 0px rgba(0, 119, 255, 0.6), 0px 2px 6px 0px rgba(0, 119, 255, 0.4), 0px 0px 0px 1.5px rgba(0, 119, 255, 0.25)"
            : "0px 0px 0px 0px rgba(0, 119, 255, 0)",
        }}
      >
        <span
          className={`flex shrink-0 transition-all duration-300 ease-out ${actif ? "-translate-y-0.5 scale-110" : ""}`}
          style={{ filter: actif ? "drop-shadow(0px 4px 6px rgba(0, 119, 255, 0.85)) drop-shadow(0px 0px 9px rgba(0, 119, 255, 0.5))" : "none" }}
        >
          <Icone className={`h-[22px] w-[22px] transition-colors duration-300 ${actif ? "text-[color:var(--brand-blue-end)]" : "text-black"}`} />
        </span>
        <span className={`text-center text-[10px] leading-tight transition-colors duration-300 ${actif ? "font-bold text-[color:var(--brand-blue-end)]" : "font-semibold text-black"}`}>
          {label}
        </span>
      </span>
    </Link>
  );
}

/** Barre du bas de l'app Revendeur — 4 onglets (Accueil/Catégorie/Ventes/Profil). */
export function BottomNavBoutique() {
  const pathname = usePathname();

  return (
    <nav
      className="sticky bottom-0 z-20 flex items-center bg-white px-1 pb-[max(env(safe-area-inset-bottom),0.25rem)] pt-1"
      style={{ boxShadow: "0px -2px 4px 0px rgba(0, 0, 0, 0.12)" }}
    >
      {ONGLETS.map((onglet) => (
        <Onglet key={onglet.href} {...onglet} actif={estActif(onglet.href, pathname)} />
      ))}
    </nav>
  );
}
