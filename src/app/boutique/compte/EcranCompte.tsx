"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { BellIcon, CameraIcon, ChevronLeftIcon, ChevronRightIcon, GridIcon, PencilIcon, UserIcon, WalletIcon } from "@/components/icons";
import { useRetour } from "@/lib/navigation";

const DEGRADE_HEADER = "linear-gradient(90deg, #0077FF 0%, #00BFFF 100%)";

type ProfilRevendeur = { nom: string; prenom: string | null; telephone: string | null; photo: string | null; created_at: string };

function LigneMenu({ icone, iconeClasse, label, onClick }: { icone: ReactNode; iconeClasse: string; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 py-3.5 text-left">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconeClasse}`}>{icone}</span>
      <span className="flex-1 text-sm font-bold text-brand-ink">{label}</span>
      <ChevronRightIcon className="h-4 w-4 shrink-0 text-brand-muted" />
    </button>
  );
}

/** "Membre depuis novembre 2026". */
function membreDepuis(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : `Membre depuis ${date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}`;
}

/**
 * « Mon compte » du Revendeur (avatar du profil Boutique) — version allégée
 * de l'écran Compte du Livreur : pas de missions, de véhicule ni de pièces.
 * Photo, identité, raccourcis Boutique, modification du profil,
 * notifications et déconnexion.
 */
export function EcranCompte() {
  const { user, token, logout } = useAuth();
  const router = useRouter();
  const retour = useRetour("/boutique/profil");
  const [profil, setProfil] = useState<ProfilRevendeur | null>(null);
  const [chargementPhoto, setChargementPhoto] = useState(false);
  const inputPhotoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!token) return;
    let annule = false;
    apiFetch<ProfilRevendeur>("/moi/profil", { token })
      .then((data) => {
        if (!annule) setProfil(data);
      })
      .catch(() => {});
    return () => {
      annule = true;
    };
  }, [token]);

  async function onChoisirPhoto(fichier: File | undefined) {
    if (!fichier || !token) return;
    setChargementPhoto(true);
    try {
      const formData = new FormData();
      formData.append("photo", fichier);
      const misAJour = await apiFetch<{ photo: string | null }>("/moi/profil/photo", { method: "POST", token, body: formData });
      setProfil((p) => (p ? { ...p, photo: misAJour.photo } : p));
    } catch {
      // Silencieux : l'avatar reste inchangé, le revendeur peut réessayer.
    } finally {
      setChargementPhoto(false);
      if (inputPhotoRef.current) inputPhotoRef.current.value = "";
    }
  }

  const nom = user?.prenom ? `${user.prenom} ${user.nom}` : user?.nom;

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#f2f5fa]">
      <div className="relative shrink-0 rounded-b-[30px] px-4 pb-8 pt-6 text-white" style={{ background: DEGRADE_HEADER }}>
        <div className="flex items-center gap-3">
          <button type="button" onClick={retour} aria-label="Retour" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
          <p className="text-lg font-extrabold">Mon compte</p>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <div className="relative">
            <span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-[22px] border-[3px] border-white bg-[#EAF3FF] text-[color:var(--brand-blue-end)]">
              {profil?.photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- domaine backend dynamique, pas de config next/image nécessaire ici
                <img src={profil.photo} alt="" className="h-full w-full object-cover" />
              ) : (
                <UserIcon className="h-9 w-9" />
              )}
            </span>
            <button
              type="button"
              onClick={() => inputPhotoRef.current?.click()}
              disabled={chargementPhoto}
              aria-label="Modifier la photo de profil"
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[color:var(--brand-blue-end)] shadow disabled:opacity-60"
            >
              <CameraIcon className="h-4 w-4" />
            </button>
            <input ref={inputPhotoRef} type="file" accept="image/*" className="hidden" onChange={(e) => onChoisirPhoto(e.target.files?.[0])} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xl font-extrabold leading-tight">{nom}</p>
            <p className="mt-1 text-sm text-white/85">{profil?.telephone ?? ""}</p>
            <p className="mt-1 inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
              Revendeur{profil ? ` · ${membreDepuis(profil.created_at)}` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-4 mt-5 divide-y divide-brand-line rounded-[22px] bg-white px-4" style={{ boxShadow: "0px 1px 1px 0px rgba(0, 0, 0, 0.25)" }}>
        <LigneMenu icone={<GridIcon className="h-4.5 w-4.5" />} iconeClasse="bg-orange-50 text-orange-500" label="Mes ventes" onClick={() => router.push("/boutique/ventes")} />
        <LigneMenu icone={<WalletIcon className="h-4.5 w-4.5" />} iconeClasse="bg-emerald-50 text-emerald-600" label="Mon portefeuille" onClick={() => router.push("/boutique/portefeuille")} />
        <LigneMenu icone={<BellIcon className="h-4.5 w-4.5" />} iconeClasse="bg-amber-50 text-amber-500" label="Notifications" onClick={() => router.push("/notifications")} />
        <LigneMenu
          icone={<PencilIcon className="h-4.5 w-4.5" />}
          iconeClasse="bg-blue-50 text-[color:var(--brand-blue-end)]"
          label="Modifier mon profil"
          onClick={() => router.push("/modifier-profil")}
        />
      </div>

      <div className="px-4 pb-8 pt-6">
        <button type="button" onClick={() => logout()} className="h-12 w-full rounded-full bg-black text-xs font-extrabold uppercase tracking-wide text-white">
          Déconnexion
        </button>
      </div>
    </div>
  );
}
