"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { accueilEspace, useAuth, type EspaceApp } from "@/context/AuthContext";

/**
 * Protège un espace de l'app. `role` : l'espace réservé (Boutique =
 * revendeur, QR Commerces = recruteur) — un compte de l'autre rôle est
 * renvoyé vers son propre accueil ; sans session, on ouvre la connexion de
 * cet espace.
 */
export function RouteGuard({ children, role }: { children: ReactNode; role?: EspaceApp }) {
  const { user, pret, choisirEspace } = useAuth();
  const router = useRouter();
  const mauvaisRole = Boolean(user && role && user.type_utilisateur !== role);

  useEffect(() => {
    if (!pret) return;
    if (!user) {
      if (role) choisirEspace(role);
      router.replace("/connexion");
    } else if (mauvaisRole) {
      router.replace(accueilEspace(user.type_utilisateur));
    }
    // choisirEspace change d'identité à chaque rendu (fonction du contexte) : volontairement hors dépendances.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, user, mauvaisRole, role, router]);

  if (!pret || !user || mauvaisRole) {
    return <div className="flex h-screen w-screen items-center justify-center text-sm text-brand-muted">Chargement…</div>;
  }

  return <>{children}</>;
}
