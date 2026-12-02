import type { ReactNode } from "react";
import { RouteGuard } from "@/components/RouteGuard";

/**
 * Espace Recruteur (système QR Commerces, repris de l'app « Agent terrain »
 * Daymond aux couleurs Ordi'Space) — réservé aux comptes recruteur. Même
 * cadre « carte centrée » que la Boutique sur ordinateur.
 */
export default function RecruteurLayout({ children }: { children: ReactNode }) {
  return (
    <RouteGuard role="recruteur">
      <div className="recruteur relative mx-auto min-h-dvh w-full max-w-xl overflow-x-hidden bg-gray-50 md:shadow-2xl md:shadow-slate-900/15 md:ring-1 md:ring-black/5">
        {children}
      </div>
    </RouteGuard>
  );
}
