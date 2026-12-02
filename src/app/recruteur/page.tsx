'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { dashboardApi, type DashboardData } from '@/lib/recruteur/api';
import BottomNav from '@/components/recruteur/BottomNav';

function formatFcfa(n: number) {
  return n.toLocaleString('fr-FR') + ' FCFA';
}

// ── Weekly bar chart ──────────────────────────────────────────────────────────

const DAY_LABELS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

function WeeklyChart({ dailyCounts }: { dailyCounts: Record<string, number> }) {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today);
  monday.setDate(today.getDate() + mondayOffset);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = d.toISOString().split('T')[0];
    return { key, label: DAY_LABELS[i], count: dailyCounts[key] ?? 0 };
  });

  const max = Math.max(...days.map(d => d.count), 1);
  const todayKey = today.toISOString().split('T')[0];

  return (
    <div className="flex items-end gap-1.5 h-16 px-1 mt-3">
      {days.map(day => {
        const pct = (day.count / max) * 100;
        const isToday = day.key === todayKey;
        return (
          <div key={day.key} className="flex-1 flex flex-col items-center gap-1">
            {day.count > 0 && (
              <span className="text-[9px] font-bold text-rec-600">{day.count}</span>
            )}
            <div className="w-full flex-1 flex items-end">
              <div
                className="w-full rounded-t-md transition-all duration-700"
                style={{
                  height: day.count > 0 ? `${Math.max(pct, 10)}%` : '3px',
                  background: isToday
                    ? 'linear-gradient(180deg,#0077FF,#00BFFF)'
                    : day.count > 0 ? 'rgba(0,119,255,0.28)' : 'rgba(0,0,0,0.06)',
                }}
              />
            </div>
            <span className={`text-[10px] font-medium ${isToday ? 'text-rec-600 font-bold' : 'text-gray-400'}`}>
              {day.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────

const BADGE_CONFIG = {
  gold:   { label: 'Top Recruteur',      emoji: '🥇', text: 'text-yellow-700',  bg: 'bg-yellow-50',  border: 'border-yellow-200' },
  silver: { label: 'Recruteur Confirmé', emoji: '🥈', text: 'text-gray-600',    bg: 'bg-gray-50',    border: 'border-gray-200' },
  bronze: { label: 'Recruteur Actif',    emoji: '🥉', text: 'text-rec-700',  bg: 'bg-rec-50',  border: 'border-rec-200' },
} as const;

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi.get()
      .then(res => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  const wp = data?.wallet;
  const progress = data?.weekly_progress;
  const progressPct = Math.min(progress?.progress_percent ?? 0, 100);

  return (
    <div className="min-h-screen bg-gray-50 pb-nav">

      {/* ── Header orange ───────────────────────────────────────────── */}
      <div className="relative overflow-hidden px-5 pt-safe pb-8"
        style={{ background: 'linear-gradient(160deg, #0077FF 0%, #00BFFF 55%, #0b3b8c 100%)' }}>
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-black/10 rounded-full blur-xl pointer-events-none" />

        {/* Greeting row */}
        <div className="relative flex items-center justify-between mt-4 mb-5">
          <div className="animate-fade-in">
            {loading ? (
              <>
                <div className="skeleton h-3 w-16 rounded-full mb-1.5" />
                <div className="skeleton h-5 w-32 rounded-full mb-1" />
                <div className="skeleton h-3 w-20 rounded-full" />
              </>
            ) : (
              <>
                <p className="text-white/70 text-xs font-medium">Bonjour,</p>
                <h1 className="text-xl font-black text-white tracking-tight">{data?.agent.name ?? '—'}</h1>
                {data?.agent.city && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <svg className="w-3 h-3 text-white/50" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    <p className="text-white/60 text-xs">{data.agent.city}</p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Avatar → page compte */}
          <Link href="/recruteur/compte" className="press">
            <div className="w-12 h-12 bg-white/20 backdrop-blur rounded-full flex items-center justify-center border-2 border-white/30">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
              </svg>
            </div>
          </Link>
        </div>

        {/* Statistique Portefeuille card */}
        <div className="relative glass-rec rounded-3xl p-5 animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest">Statistique</p>
              <p className="text-white/90 text-xs font-semibold">Portefeuille</p>
            </div>
            <Link href="/recruteur/wallet" className="flex items-center gap-1 text-white/60 text-xs press">
              <span>Détails</span>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="skeleton h-9 w-44 rounded-full" />
              <div className="flex gap-3">
                <div className="skeleton h-14 flex-1 rounded-2xl" />
                <div className="skeleton h-14 flex-1 rounded-2xl" />
              </div>
            </div>
          ) : (
            <>
              <p className="text-3xl font-black text-white mb-3">
                {wp ? formatFcfa(wp.instant_balance) : '0 FCFA'}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-black/15 rounded-2xl p-3">
                  <p className="text-white/55 text-[10px] mb-0.5">Gains</p>
                  <p className="text-base font-bold text-white">{wp ? formatFcfa(wp.weekly_balance) : '—'}</p>
                </div>
                <div className="bg-black/15 rounded-2xl p-3">
                  <p className="text-white/55 text-[10px] mb-0.5">Total gagné</p>
                  <p className="text-base font-bold text-white">{wp ? formatFcfa(wp.total_earned) : '—'}</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Content ─────────────────────────────────────────────────── */}
      <div className="px-4 pt-4 pb-6 space-y-4">

        {/* Stats 3 colonnes */}
        <div className="grid grid-cols-3 gap-3 animate-slide-up">
          {loading ? (
            [1,2,3].map(i => (
              <div key={i} className="skeleton h-20 rounded-2xl" />
            ))
          ) : (
            <>
              <div className="bg-white rounded-2xl p-3 text-center shadow-card border border-gray-50">
                <p className="text-2xl font-black text-rec-600">{data?.total_commerces_all_time ?? 0}</p>
                <p className="text-[11px] text-gray-500 mt-0.5 font-medium">Total</p>
              </div>
              <div className="bg-white rounded-2xl p-3 text-center shadow-card border border-gray-50">
                <p className="text-2xl font-black text-green-600">{progress?.total_commerces ?? 0}</p>
                <p className="text-[11px] text-gray-500 mt-0.5 font-medium">Cette semaine</p>
              </div>
              <div className="bg-white rounded-2xl p-3 text-center shadow-card border border-gray-50">
                <p className="text-2xl font-black text-gray-600">{progress?.remaining ?? '—'}</p>
                <p className="text-[11px] text-gray-500 mt-0.5 font-medium">Restants</p>
              </div>
            </>
          )}
        </div>

        {/* Régularité — streak + badge */}
        <div className="animate-slide-up" style={{ animationDelay: '0.05s' }}>
          {loading ? (
            <div className="skeleton h-20 rounded-2xl" />
          ) : (
            <div className="bg-white rounded-2xl p-4 shadow-card border border-gray-50">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Régularité</p>
              <div className="flex items-center gap-4">
                {/* Streak */}
                <div className="flex items-center gap-2.5">
                  <span className={`text-2xl ${(data?.streak_days ?? 0) > 0 ? 'animate-pulse' : ''}`}>🔥</span>
                  <div>
                    <p className={`text-lg font-black leading-none ${
                      (data?.streak_days ?? 0) >= 7 ? 'text-rec-500'
                      : (data?.streak_days ?? 0) >= 3 ? 'text-amber-500'
                      : 'text-gray-400'
                    }`}>
                      {data?.streak_days ?? 0} jour{(data?.streak_days ?? 0) > 1 ? 's' : ''}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-0.5">consécutifs</p>
                  </div>
                </div>

                {/* Séparateur */}
                {data?.badge && <div className="w-px h-10 bg-gray-100" />}

                {/* Badge */}
                {data?.badge && (() => {
                  const cfg = BADGE_CONFIG[data.badge as keyof typeof BADGE_CONFIG];
                  return (
                    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${cfg.bg} ${cfg.border}`}>
                      <span className="text-xl">{cfg.emoji}</span>
                      <div>
                        <p className={`text-xs font-bold ${cfg.text}`}>{cfg.label}</p>
                        <p className="text-[10px] text-gray-400">Badge semaine</p>
                      </div>
                    </div>
                  );
                })()}

                {/* Si pas de badge */}
                {!data?.badge && (
                  <p className="text-xs text-gray-400 ml-2">Recrutez 15+ commerces pour obtenir un badge</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Objectif hebdomadaire */}
        <div className="bg-white rounded-2xl p-5 shadow-card border border-gray-50 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-bold text-gray-900">Objectif hebdomadaire</p>
              {progress && <p className="text-xs text-gray-400 mt-0.5">{progress.week_start} → {progress.week_end}</p>}
            </div>
            {progress && (
              <div className="text-right">
                <p className="text-[10px] text-gray-400">Bonus estimé</p>
                <p className="text-sm font-black text-rec-600">{formatFcfa(progress.estimated_payment)}</p>
              </div>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="skeleton h-3 rounded-full" />
              <div className="skeleton h-16 rounded-xl" />
            </div>
          ) : progress ? (
            <>
              {/* Barre de progression */}
              <div className="flex items-center gap-3 mb-2">
                <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg, #0077FF, #00BFFF)' }}
                  />
                </div>
                <span className="text-xs font-bold text-rec-600 w-9 text-right">{progressPct.toFixed(0)}%</span>
              </div>
              <p className="text-xs text-gray-500 mb-4">
                <span className="font-bold text-gray-800">{progress.total_commerces}</span> / {progress.weekly_quota} commerces
                <span className="mx-1.5 text-gray-300">·</span>
                <span className="text-gray-400">{progress.remaining} restants</span>
              </p>

              {/* Jalons */}
              <div className="flex gap-1.5 mb-4">
                {[15, 30, 45, 60, 75, 90].map(m => {
                  const done = (progress.total_commerces ?? 0) >= m;
                  return (
                    <div key={m} className="flex-1 flex flex-col items-center gap-1">
                      <div className={`w-full h-1.5 rounded-full transition-colors duration-500 ${done ? 'bg-rec-500' : 'bg-gray-200'}`} />
                      <span className={`text-[9px] font-medium ${done ? 'text-rec-600' : 'text-gray-300'}`}>{m}</span>
                    </div>
                  );
                })}
              </div>

              {/* Graphique activité */}
              <div>
                <p className="text-xs text-gray-400 font-medium">Activité de la semaine</p>
                <WeeklyChart dailyCounts={progress.daily_counts ?? {}} />
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-400 text-center py-2">Aucune donnée</p>
          )}
        </div>

      </div>

      <BottomNav />
    </div>
  );
}