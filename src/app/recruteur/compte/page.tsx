'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { dashboardApi, type DashboardData } from '@/lib/recruteur/api';
import BottomNav from '@/components/recruteur/BottomNav';

// ── Accordéon ────────────────────────────────────────────────────────────────

function AccordionCard({
  title,
  icon,
  accentColor,
  children,
  defaultOpen = false,
}: {
  title: string;
  icon: React.ReactNode;
  accentColor: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white rounded-2xl shadow-card overflow-hidden border border-gray-50">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-4 press"
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: accentColor }}
          >
            {icon}
          </div>
          <p className="text-sm font-bold text-gray-900 text-left">{title}</p>
        </div>
        <svg
          className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="px-5 pb-5 border-t border-gray-50 pt-4 animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function ComptePage() {
  const router = useRouter();
  const { logout } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi.get()
      .then(res => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  async function handleLogout() {
    await logout();
    router.replace('/');
  }

  const agent = data?.agent;

  return (
    <div className="min-h-screen bg-gray-50 pb-nav">

      {/* Header */}
      <div className="relative overflow-hidden px-5 pt-safe pb-10"
        style={{ background: 'linear-gradient(160deg, #0077FF 0%, #00BFFF 55%, #0b3b8c 100%)' }}>
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative mt-4 flex items-center gap-4">
          <div className="w-16 h-16 bg-white/20 backdrop-blur rounded-full flex items-center justify-center border-2 border-white/30 flex-shrink-0">
            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            {loading ? (
              <>
                <div className="skeleton h-5 w-36 rounded-full mb-2" />
                <div className="skeleton h-3 w-24 rounded-full" />
              </>
            ) : (
              <>
                <h1 className="text-xl font-black text-white">{agent?.name ?? '—'}</h1>
                <p className="text-white/70 text-sm mt-0.5">Recruteur</p>
                {agent?.city && <p className="text-white/55 text-xs mt-0.5">{agent.city}</p>}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 mt-4 space-y-3">

        {/* Infos agent */}
        <div className="bg-white rounded-3xl shadow-card overflow-hidden animate-slide-up">
          <div className="px-5 py-4 border-b border-gray-50">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Informations</p>
          </div>
          <div className="divide-y divide-gray-50">
            {loading ? (
              [1,2,3].map(i => (
                <div key={i} className="flex items-center justify-between px-5 py-3.5">
                  <div className="skeleton h-3 w-20 rounded-full" />
                  <div className="skeleton h-3 w-32 rounded-full" />
                </div>
              ))
            ) : (
              [
                { label: 'Nom complet', value: agent?.name },
                { label: 'Téléphone',   value: agent?.phone },
                { label: 'Email',       value: agent?.email ?? '—' },
                { label: 'Ville',       value: agent?.city ?? '—' },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between px-5 py-3.5">
                  <span className="text-sm text-gray-500">{row.label}</span>
                  <span className="text-sm font-semibold text-gray-800 text-right max-w-[55%] truncate">{row.value}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── 1. Comment ça marche ───────────────────────────────────── */}
        <AccordionCard
          title="Comment ça marche ?"
          accentColor="linear-gradient(135deg,#0077FF,#00BFFF)"
          defaultOpen
          icon={
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          }
        >
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-rec-600 uppercase tracking-wider mb-2">Mission</p>
              <p className="text-sm text-gray-600 leading-relaxed mb-3">
                Le <span className="font-semibold text-gray-800">Recruteur Ordi’Space</span> est chargé de recenser et recruter les commerces de sa zone afin de les intégrer au réseau Ordi’Space.
              </p>
              <div className="space-y-1.5">
                {[
                  'Présenter le programme Ordi’Space aux commerçants',
                  'Accompagner le commerçant dans la création de son compte Ordi’Space',
                  'Configurer l\'affiche QR Ordi’Space dans le commerce',
                  'Enregistrer les informations du commerce',
                  'Développer le réseau Ordi’Space dans sa zone',
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-rec-500 mt-1.5 flex-shrink-0" />
                    <p className="text-sm text-gray-600">{item}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-gray-100 pt-4">
              <p className="text-xs font-bold text-rec-600 uppercase tracking-wider mb-3">Procédure</p>
              <div className="space-y-3">
                {[
                  { n: '1', title: 'Identifier un commerce',    desc: 'Présenter Ordi’Space et obtenir l\'accord du gérant.' },
                  { n: '2', title: 'Créer le compte',           desc: 'Accompagner le commerçant dans la création de son compte Ordi’Space.' },
                  { n: '3', title: 'Configurer le QR Code',     desc: 'Scanner l\'affiche QR et le QR du commerçant afin d\'effectuer l\'association automatique.' },
                  { n: '4', title: 'Enregistrer le commerce',   desc: 'Ajouter les informations du commerce ainsi que les photos demandées.' },
                  { n: '5', title: 'Valider l\'installation',   desc: 'Installer l\'affiche et finaliser l\'enregistrement du commerce.' },
                ].map(step => (
                  <div key={step.n} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-black text-white"
                      style={{ background: 'linear-gradient(135deg,#0077FF,#00BFFF)' }}>
                      {step.n}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{step.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </AccordionCard>

        {/* ── 2. Rémunération ────────────────────────────────────────── */}
        <AccordionCard
          title="Rémunération"
          accentColor="linear-gradient(135deg,#10b981,#059669)"
          icon={
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        >
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
              <p className="text-[10px] font-bold text-green-600 uppercase tracking-wider mb-1">Gains journaliers</p>
              <p className="text-2xl font-black text-green-700">2 000 FCFA <span className="text-sm font-semibold">/ jour</span></p>
              <p className="text-xs text-green-600 mt-1.5">Rémunération fixe accordée aux recruteurs respectant les objectifs de recrutement.</p>
              <p className="text-xs text-green-500 mt-1 font-medium">Paiement chaque samedi à partir de 15h00.</p>
            </div>
            <div className="bg-rec-50 border border-rec-200 rounded-2xl p-4">
              <p className="text-[10px] font-bold text-rec-600 uppercase tracking-wider mb-1">Gains instantanés</p>
              <p className="text-2xl font-black text-rec-600">100 FCFA <span className="text-sm font-semibold">/ commerce</span></p>
              <p className="text-xs text-rec-700 mt-1.5">Chaque commerce validé génère automatiquement 100 FCFA crédités instantanément sur votre compte.</p>
              <p className="text-xs text-gray-500 mt-1">Ces gains sont consultables et récupérables selon les procédures de paiement en vigueur.</p>
            </div>
          </div>
        </AccordionCard>

        {/* ── 3. Conditions et règles ────────────────────────────────── */}
        <AccordionCard
          title="Conditions et règles obligatoires"
          accentColor="linear-gradient(135deg,#6366f1,#4f46e5)"
          icon={
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          }
        >
          <div className="space-y-2.5">
            <p className="text-sm text-gray-600 mb-3">Chaque Recruteur Ordi’Space s’engage à :</p>
            {[
              'Installer uniquement les affiches officielles Ordi’Space',
              'Fournir des informations réelles et vérifiables sur les commerces enregistrés',
              'Ajouter les photos demandées lors de l\'enregistrement du commerce',
              'Veiller à ce que l\'affiche soit correctement installée et visible dans le commerce',
              'Respecter l\'ensemble des procédures et consignes Ordi’Space',
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg className="w-3 h-3 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-sm text-gray-700">{item}</p>
              </div>
            ))}
          </div>
        </AccordionCard>

        {/* ── 4. Objectifs de performance ────────────────────────────── */}
        <AccordionCard
          title="Objectifs de performance"
          accentColor="linear-gradient(135deg,#f59e0b,#d97706)"
          icon={
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
            </svg>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-center">
                <p className="text-2xl font-black text-amber-700">15</p>
                <p className="text-xs font-bold text-amber-600 mt-0.5">commerces / jour</p>
                <p className="text-[10px] text-gray-500 mt-1">Objectif journalier</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-center">
                <p className="text-2xl font-black text-amber-700">90</p>
                <p className="text-xs font-bold text-amber-600 mt-0.5">commerces / semaine</p>
                <p className="text-[10px] text-gray-500 mt-1">Avant sam. 15h00</p>
              </div>
            </div>
            <div className="space-y-3">
              {[
                { title: 'Report automatique', desc: 'Si vous recrutez plus de 15 commerces sur une journée, l\'excédent compense automatiquement les jours où vous n\'avez pas atteint l\'objectif.' },
                { title: 'Dépassement de l\'objectif', desc: 'Les commerces au-delà des 90 requis ne donnent pas de rémunération journalière supplémentaire. Les gains instantanés de 100 FCFA continuent sans limitation.' },
                { title: 'Pénalité de performance', desc: 'Si l\'objectif de 90 commerces n\'est pas atteint avant le samedi à 15h00, une retenue de 500 FCFA est appliquée pour chaque commerce manquant.' },
              ].map(item => (
                <div key={item.title} className="bg-gray-50 rounded-xl p-3.5">
                  <p className="text-xs font-bold text-gray-700 mb-1">{item.title}</p>
                  <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </AccordionCard>

        {/* ── 5. Interdictions ───────────────────────────────────────── */}
        <AccordionCard
          title="Interdictions"
          accentColor="linear-gradient(135deg,#ef4444,#dc2626)"
          icon={
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          }
        >
          <div className="space-y-2.5">
            {[
              'Enregistrer de faux commerces',
              'Utiliser de fausses informations',
              'Télécharger ou utiliser de fausses photos',
              'Configurer un QR code sans installation réelle de l\'affiche',
              'Modifier ou contourner les procédures officielles',
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg className="w-3 h-3 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
                <p className="text-sm text-gray-700">{item}</p>
              </div>
            ))}
          </div>
        </AccordionCard>

        {/* ── 6. Fraudes et sanctions ────────────────────────────────── */}
        <AccordionCard
          title="Fraudes et sanctions"
          accentColor="linear-gradient(135deg,#1f2937,#111827)"
          icon={
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          }
        >
          <div className="bg-red-50 border border-red-100 rounded-2xl p-4 space-y-2.5">
            {[
              'Toute tentative de fraude entraîne la suspension immédiate du compte Recruteur.',
              'Les gains en attente de paiement sont annulés.',
              'Les commissions liées aux opérations frauduleuses sont supprimées.',
              'Ordi’Space se réserve le droit d\'exclure définitivement tout recruteur impliqué dans des activités frauduleuses.',
              'Toute récidive entraîne une exclusion immédiate et définitive du programme.',
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636a9 9 0 010 12.728M5.636 5.636a9 9 0 000 12.728M12 8v4m0 4h.01" />
                </svg>
                <p className="text-sm text-red-800">{item}</p>
              </div>
            ))}
          </div>
        </AccordionCard>

        {/* Déconnexion */}
        <div className="pt-1 pb-2">
          <button
            onClick={handleLogout}
            className="w-full py-4 rounded-3xl border-2 border-red-100 bg-white text-red-500 font-bold text-sm flex items-center justify-center gap-2.5 press shadow-sm"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Se déconnecter
          </button>
        </div>

      </div>

      <BottomNav />
    </div>
  );
}