"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { accueilEspace, useAuth, type EspaceApp } from "@/context/AuthContext";

type Choix = {
  espace: EspaceApp;
  titre: string;
  accroche: string;
  atouts: string[];
  /** Couleurs de l'espace : début et fin du dégradé, halo. */
  c1: string;
  c2: string;
  halo: string;
  icone: ReactNode;
};

const CHOIX: Choix[] = [
  {
    espace: "revendeur",
    titre: "Revendeur",
    accroche: "Revends le catalogue Ordi'Space et encaisse une commission sur chaque vente.",
    atouts: ["Liens de vente", "Vitrine + QR", "Commissions"],
    c1: "#8b5cf6",
    c2: "#22d3ee",
    halo: "rgba(139,92,246,0.55)",
    icone: (
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
        <circle cx="7.5" cy="7.5" r="1.5" />
      </svg>
    ),
  },
  {
    espace: "recruteur",
    titre: "Recruteur",
    accroche: "Recrute des commerces sur le terrain, pose les affiches QR et suis tes gains chaque semaine.",
    atouts: ["Scan QR", "100 F / commerce", "Paie du samedi"],
    c1: "#0077ff",
    c2: "#00e0ff",
    halo: "rgba(0,140,255,0.55)",
    icone: (
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
      </svg>
    ),
  },
];

const PHRASES = ["Revends le catalogue.", "Recrute des commerces.", "Gagne à chaque action.", "Pilote tout depuis ton téléphone."];

const BANDEAU = ["Catalogue Ordi'Space", "Liens de vente", "Vitrine & QR", "Affiches QR Commerces", "Commissions en direct", "Retraits Mobile Money", "Paie chaque samedi", "Connexion WhatsApp"];

/** Particules : positions pseudo-aléatoires mais fixes (identiques à chaque rendu). */
const PARTICULES = Array.from({ length: 34 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.6789;
  const frac = (x: number) => x - Math.floor(x);
  return { x: frac(a) * 100, y: frac(b) * 100, taille: 1 + frac(a * 3) * 2.5, delai: frac(b * 7) * 6, duree: 4 + frac(a * 5) * 6 };
});

/** Machine à écrire : écrit, marque une pause, efface, passe à la phrase suivante. */
function useMachineAEcrire(phrases: string[]): string {
  const [texte, setTexte] = useState("");
  const etat = useRef({ index: 0, efface: false });

  useEffect(() => {
    const { index, efface } = etat.current;
    const cible = phrases[index];
    let delai = efface ? 35 : 70;
    if (!efface && texte === cible) delai = 1600;
    if (efface && texte === "") delai = 300;

    const t = setTimeout(() => {
      if (!efface && texte === cible) {
        etat.current.efface = true;
        setTexte(cible.slice(0, -1));
      } else if (efface && texte === "") {
        etat.current = { index: (index + 1) % phrases.length, efface: false };
        setTexte(phrases[(index + 1) % phrases.length].slice(0, 1));
      } else {
        setTexte(efface ? texte.slice(0, -1) : cible.slice(0, texte.length + 1));
      }
    }, delai);
    return () => clearTimeout(t);
  }, [texte, phrases]);

  return texte;
}

function CarteEspace({ choix, rang, actif, estChoisi, onChoisir }: { choix: Choix; rang: number; actif: boolean; estChoisi: boolean; onChoisir: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);

  // Inclinaison 3D + reflet qui suit le doigt / la souris.
  function suivre(e: PointerEvent<HTMLButtonElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * 12}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 14}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  }

  function relacher() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  }

  const style = { "--c1": choix.c1, "--c2": choix.c2, "--halo": choix.halo, animationDelay: `${0.45 + rang * 0.15}s` } as CSSProperties;

  return (
    <button
      ref={ref}
      type="button"
      onClick={onChoisir}
      onPointerMove={suivre}
      onPointerLeave={relacher}
      disabled={!actif && !estChoisi}
      aria-label={`Entrer dans l'espace ${choix.titre}`}
      className={`bv-carte bv-entree group relative w-full text-left outline-none ${estChoisi ? "bv-carte-choisie" : ""} ${!actif && !estChoisi ? "bv-carte-eteinte" : ""}`}
      style={style}
    >
      {/* Bordure lumineuse en rotation */}
      <span aria-hidden className="bv-bordure" />
      <span className="relative block overflow-hidden rounded-[26px] bg-[#071530]/85 p-5 backdrop-blur-xl">
        {/* Reflet qui suit le pointeur + balayage lumineux */}
        <span aria-hidden className="bv-reflet" />
        <span aria-hidden className="bv-balayage" />
        <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full opacity-40 blur-3xl" style={{ background: choix.c1 }} />

        <span className="relative flex items-start gap-4">
          <span className="bv-tuile relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white">
            <span aria-hidden className="bv-tuile-onde" />
            {choix.icone}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight text-white">{choix.titre}</span>
              <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/60">Espace 0{rang + 1}</span>
            </span>
            <span className="mt-1 block text-[13px] leading-snug text-white/65">{choix.accroche}</span>
          </span>
        </span>

        <span className="relative mt-4 flex flex-wrap gap-1.5">
          {choix.atouts.map((a) => (
            <span key={a} className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/80">
              {a}
            </span>
          ))}
        </span>

        <span className="relative mt-5 flex items-center justify-between">
          <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
            <span className="bv-led" /> Accès sécurisé
          </span>
          <span className="bv-bouton flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold text-white">
            Entrer
            <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </span>
      </span>
    </button>
  );
}

/**
 * Bienvenue — page d'entrée de l'app, partagée par deux entités : le
 * Revendeur (Boutique) et le Recruteur (QR Commerces). Fond « techno » animé
 * (aurore, grille en perspective, particules), mascotte en orbite qui suit
 * le pointeur, titre en machine à écrire, cartes 3D interactives et
 * transition « saut » vers la connexion de l'espace choisi. Tout en CSS
 * (aucune bibliothèque) ; `prefers-reduced-motion` coupe les animations.
 */
export function EcranBienvenue() {
  const { user, pret, choisirEspace } = useAuth();
  const router = useRouter();
  const scene = useRef<HTMLElement>(null);
  const [choisi, setChoisi] = useState<EspaceApp | null>(null);
  const phrase = useMachineAEcrire(PHRASES);

  useEffect(() => {
    if (pret && user) router.replace(accueilEspace(user.type_utilisateur));
  }, [pret, user, router]);

  useEffect(() => {
    router.prefetch("/connexion");
  }, [router]);

  // Parallaxe de la scène selon la position du pointeur.
  function parallaxe(e: PointerEvent<HTMLElement>) {
    const el = scene.current;
    if (!el) return;
    el.style.setProperty("--px", `${(e.clientX / window.innerWidth - 0.5).toFixed(3)}`);
    el.style.setProperty("--py", `${(e.clientY / window.innerHeight - 0.5).toFixed(3)}`);
  }

  function choisir(espace: EspaceApp) {
    if (choisi) return;
    navigator.vibrate?.(25);
    setChoisi(espace);
    choisirEspace(espace);
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => router.push("/connexion"), reduit ? 0 : 750);
  }

  if (!pret || user) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#030b1f]">
        <span className="bv-chargeur" aria-label="Chargement" />
      </div>
    );
  }

  const choixActif = CHOIX.find((c) => c.espace === choisi);

  return (
    <main
      ref={scene}
      onPointerMove={parallaxe}
      className={`bv-scene relative min-h-dvh w-full overflow-hidden bg-[#030b1f] text-white ${choisi ? "bv-scene-saut" : ""}`}
    >
      {/* ── Fond ─────────────────────────────────────────────────────────── */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="bv-aurore bv-aurore-1" />
        <div className="bv-aurore bv-aurore-2" />
        <div className="bv-aurore bv-aurore-3" />
        <div className="bv-grille" />
        <div className="bv-scanline" />
        {PARTICULES.map((p, i) => (
          <span
            key={i}
            className="bv-particule"
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.taille, height: p.taille, animationDelay: `${p.delai}s`, animationDuration: `${p.duree}s` }}
          />
        ))}
      </div>

      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 pb-6 pt-5 md:px-10">
        {/* ── Barre du haut ───────────────────────────────────────────────── */}
        <header className="bv-entree flex items-center justify-between" style={{ animationDelay: "0.05s" }}>
          <span className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 backdrop-blur">
              <Image src="/images/mascotte.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
            </span>
            <span className="text-[15px] font-black tracking-tight">
              Ordi<span className="text-[#38bdf8]">&apos;</span>Space
            </span>
          </span>
          <span className="flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-300">
            <span className="bv-led bv-led-verte" /> En ligne
          </span>
        </header>

        <div className="flex flex-1 flex-col items-center gap-8 pt-6 md:flex-row md:items-center md:gap-14 md:pt-0">
          {/* ── Héros ─────────────────────────────────────────────────────── */}
          <section className="flex w-full flex-col items-center text-center md:w-1/2 md:items-start md:text-left">
            <div className="bv-entree bv-orbite-zone relative mx-auto h-56 w-56 md:mx-0 md:h-72 md:w-72" style={{ animationDelay: "0.15s" }}>
              <span aria-hidden className="bv-onde" />
              <span aria-hidden className="bv-onde" style={{ animationDelay: "1.3s" }} />
              <span aria-hidden className="bv-anneau bv-anneau-1">
                <span className="bv-satellite" style={{ background: "#22d3ee", boxShadow: "0 0 14px #22d3ee" }} />
              </span>
              <span aria-hidden className="bv-anneau bv-anneau-2">
                <span className="bv-satellite" style={{ background: "#a78bfa", boxShadow: "0 0 14px #a78bfa" }} />
              </span>
              <span aria-hidden className="bv-anneau bv-anneau-3" />
              <span aria-hidden className="absolute inset-10 rounded-full bg-[radial-gradient(circle,rgba(0,140,255,0.45),transparent_70%)] blur-xl" />
              <div className="bv-mascotte absolute inset-0 flex items-center justify-center">
                <Image src="/images/mascotte.png" alt="Mascotte Ordi'Space" width={190} height={190} priority className="h-36 w-36 object-contain drop-shadow-[0_18px_30px_rgba(0,119,255,0.55)] md:h-44 md:w-44" />
              </div>
            </div>

            <p className="bv-entree mt-4 font-mono text-[11px] uppercase tracking-[0.32em] text-sky-300/80" style={{ animationDelay: "0.25s" }}>
              Plateforme des partenaires terrain
            </p>
            <h1 className="bv-entree mt-2 text-4xl font-black leading-[1.05] tracking-tight md:text-6xl" style={{ animationDelay: "0.3s" }}>
              Bienvenue sur
              <br />
              <span className="bv-titre-degrade">Ordi&apos;Space</span>
            </h1>
            <p className="bv-entree mt-4 h-6 text-base font-semibold text-white/80 md:text-lg" style={{ animationDelay: "0.35s" }} aria-live="polite">
              {phrase}
              <span className="bv-curseur" aria-hidden />
            </p>
            <p className="bv-entree mt-2 max-w-sm text-sm text-white/50" style={{ animationDelay: "0.4s" }}>
              Choisis ton espace pour te connecter ou créer ton compte en quelques secondes.
            </p>
          </section>

          {/* ── Choix de l'espace ─────────────────────────────────────────── */}
          <section className="flex w-full flex-col gap-4 md:w-1/2" aria-label="Choix de l'espace">
            <p className="bv-entree flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.28em] text-white/40" style={{ animationDelay: "0.42s" }}>
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/20" />
              Sélectionne ton espace
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/20" />
            </p>
            {CHOIX.map((c, i) => (
              <CarteEspace key={c.espace} choix={c} rang={i} actif={!choisi} estChoisi={choisi === c.espace} onChoisir={() => choisir(c.espace)} />
            ))}
          </section>
        </div>

        {/* ── Bandeau défilant + pied ─────────────────────────────────────── */}
        <div className="bv-entree mt-8" style={{ animationDelay: "0.8s" }}>
          <div className="bv-bandeau relative overflow-hidden border-y border-white/10 py-2.5">
            <div className="bv-bandeau-piste flex w-max gap-8 font-mono text-[11px] uppercase tracking-[0.22em] text-white/45">
              {[...BANDEAU, ...BANDEAU].map((t, i) => (
                <span key={i} className="flex items-center gap-8">
                  {t}
                  <span className="text-sky-400/70">◆</span>
                </span>
              ))}
            </div>
          </div>
          <p className="mt-4 flex items-center justify-center gap-2 text-center text-[11px] text-white/35">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-emerald-400/80" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            Ordi&apos;Space © 2026 — Connexion sécurisée par code WhatsApp
          </p>
        </div>
      </div>

      {/* ── Transition « saut » vers la connexion ─────────────────────────── */}
      {choixActif ? (
        <div aria-hidden className="bv-saut pointer-events-none fixed inset-0 z-50" style={{ "--c1": choixActif.c1, "--c2": choixActif.c2 } as CSSProperties}>
          <span className="bv-saut-rayons" />
          <span className="bv-saut-flash" />
        </div>
      ) : null}
    </main>
  );
}
