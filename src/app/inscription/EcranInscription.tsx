"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { ApiRequestError } from "@/lib/api";
import { ChampDocument } from "@/components/auth/ChampDocument";
import { CadreAuth } from "@/components/auth/kit/CadreAuth";
import { ChampFlottant, IconePersonne } from "@/components/auth/kit/ChampFlottant";
import { BoutonAuth, BoutonRetour, Etapes, MessageErreur } from "@/components/auth/kit/BoutonAuth";
import type { HumeurMascotte } from "@/components/auth/kit/MascotteVivante";
import { useThemeAuth } from "@/components/auth/kit/themeAuth";
import { useRetour } from "@/lib/navigation";

/**
 * Numéro inconnu à l'écran /connexion — création du compte Revendeur par
 * téléphone + code WhatsApp (TelephoneAuthController::inscrire()). Un
 * revendeur ne manipule pas l'argent des livraisons : aucune pièce demandée
 * (contrairement au Livreur), seulement le nom et, s'il le souhaite, une photo.
 */
export function EcranInscription() {
  const THEME_AUTH = useThemeAuth();
  const { inscrireParTelephone, espace } = useAuth();
  const estRecruteur = espace === "recruteur";
  const router = useRouter();
  // Retour fiable même si la page a été ouverte directement (notification, lien, appli rouverte) — voir lib/navigation.ts.
  const retour = useRetour("/connexion");
  const searchParams = useSearchParams();
  const telephone = searchParams.get("telephone") ?? "";

  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  // Recruteur : ville d'activité (facultative), comme l'agent terrain Daymond.
  const [ville, setVille] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);
  const [compteurErreurs, setCompteurErreurs] = useState(0);
  const [focus, setFocus] = useState(false);
  const r = THEME_AUTH.repliques;

  async function onSoumettre(event: FormEvent) {
    event.preventDefault();
    setErreur(null);

    if (!telephone) {
      setCompteurErreurs((n) => n + 1);
      setErreur("Numéro manquant — recommence depuis l'écran de connexion.");
      return;
    }
    if (!nom.trim()) {
      setCompteurErreurs((n) => n + 1);
      setErreur("Le nom est requis.");
      return;
    }

    setChargement(true);
    try {
      const resultat = await inscrireParTelephone(telephone, nom.trim(), prenom.trim() || undefined, photo, ville.trim() || undefined);
      const params = new URLSearchParams({ telephone, user_id: String(resultat.userId) });
      if (resultat.codeDebug) params.set("code_debug", resultat.codeDebug);

      router.push(`/connexion/verification?${params.toString()}`);
    } catch (e) {
      setCompteurErreurs((n) => n + 1);
      const premierMessageDeChamp = e instanceof ApiRequestError ? Object.values(e.fields ?? {})[0]?.[0] : undefined;
      setErreur(premierMessageDeChamp ?? (e instanceof ApiRequestError ? e.message : "Impossible de créer le compte. Vérifiez votre connexion internet."));
    } finally {
      setChargement(false);
    }
  }

  let humeur: HumeurMascotte = "repos";
  let bulle = r.nom;
  if (erreur) {
    humeur = "erreur";
    bulle = r.erreur;
  } else if (nom.trim()) {
    humeur = "saisie";
    bulle = r.salut;
  } else if (focus) {
    humeur = "saisie";
  }

  return (
    <CadreAuth humeur={humeur} bulle={bulle} declencheur={compteurErreurs}>
      <form onSubmit={onSoumettre} className="flex flex-1 flex-col" noValidate>
        <div className="flex items-center gap-3">
          <BoutonRetour onClick={retour} />
          <div className="flex-1">
            <Etapes etapes={["Numéro", "Profil", "Code"]} active={1} />
          </div>
        </div>

        <h2 className="mt-5 text-center text-3xl font-black text-slate-900">Crée ton compte</h2>
        <p className="mt-1.5 text-center text-sm text-slate-500">
          Espace {THEME_AUTH.espace}
          {telephone ? <span className="font-bold text-[var(--auth-accent)]"> · +{telephone.replace(/^\+/, "")}</span> : null}
        </p>

        <div className="mt-6 flex flex-col gap-4">
          <ChampFlottant
            type="text"
            label="Nom"
            value={nom}
            onChange={(v) => {
              setNom(v);
              setErreur(null);
            }}
            icone={<IconePersonne />}
            valide={nom.trim().length > 1}
            enErreur={Boolean(erreur) && !nom.trim()}
            declencheurErreur={compteurErreurs}
            autoComplete="family-name"
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
          />
          <ChampFlottant
            type="text"
            label="Prénom (optionnel)"
            value={prenom}
            onChange={setPrenom}
            icone={<IconePersonne />}
            autoComplete="given-name"
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
          />
          {estRecruteur ? (
            <ChampFlottant
              type="text"
              label="Ville (optionnel)"
              value={ville}
              onChange={setVille}
              icone={<IconePersonne />}
              autoComplete="address-level2"
              onFocus={() => setFocus(true)}
              onBlur={() => setFocus(false)}
            />
          ) : null}
        </div>

        <div className="mt-6">
          <ChampDocument label="Photo de profil (optionnelle)" fichier={photo} onChange={setPhoto} />
        </div>

        <MessageErreur erreur={erreur} />

        <BoutonAuth type="submit" chargement={chargement} texteChargement="Création…" className="mt-8">
          Créer mon compte
        </BoutonAuth>

        <Link href="/connexion" className="mt-4 text-center text-sm font-bold text-[var(--auth-accent)] underline-offset-2 hover:underline">
          Déjà un compte ? Se connecter
        </Link>
      </form>
    </CadreAuth>
  );
}
