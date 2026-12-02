'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { commercesApi, type Commerce } from '@/lib/recruteur/api';
import BottomNav from '@/components/recruteur/BottomNav';

const ACTIVITY_LABELS: Record<string, string> = {
  boutique: 'Boutique', magasin: 'Magasin', restaurant: 'Restaurant',
  mobile_money: 'Mobile Money', cybercafe: 'Cybercafé', pharmacie: 'Pharmacie',
  salon: 'Salon', librairie: 'Librairie', autres: 'Autres',
};

const ACTIVITY_ICONS: Record<string, string> = {
  boutique: '🛍️', magasin: '🏪', restaurant: '🍽️', mobile_money: '📱',
  cybercafe: '💻', pharmacie: '💊', salon: '✂️', librairie: '📚', autres: '🏢',
};

const STATUS_CONFIG: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  actif: { bg: 'bg-green-500/15', text: 'text-green-400', dot: 'bg-green-400', label: 'Actif' },
  inactif: { bg: 'bg-white/8', text: 'text-white/40', dot: 'bg-white/30', label: 'Inactif' },
  suspendu: { bg: 'bg-red-500/15', text: 'text-red-400', dot: 'bg-red-400', label: 'Suspendu' },
};

function getFacadeUrl(commerce: Commerce): string | null {
  return commerce.photos?.find(p => p.type === 'facade')?.url ?? null;
}

export default function CommercesPage() {
  const router = useRouter();
  const [commerces, setCommerces] = useState<Commerce[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [selected, setSelected] = useState<Commerce | null>(null);
  const [viewPhoto, setViewPhoto] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  const load = useCallback(async (p: number) => {
    try {
      const res = await commercesApi.list({ page: p });
      const d = res.data;
      setCommerces(prev => p === 1 ? d.data : [...prev, ...d.data]);
      setLastPage(d.meta.last_page);
      setTotal(d.meta.total ?? 0);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- premier chargement de la liste (état mis à jour après la réponse)
    load(1);
  }, [router, load]);

  function loadMore() {
    const next = page + 1;
    setPage(next);
    load(next);
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-nav">

      {/* Header */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-sm">
        <div className="flex items-center h-14 px-4 gap-3">
          <div className="flex-1">
            <h1 className="text-base font-bold text-gray-900">Mes commerces</h1>
            {!loading && <p className="text-xs text-gray-400">{total} recrutés au total</p>}
          </div>
          <button
            onClick={() => router.push('/recruteur/scanner')}
            className="flex items-center gap-1.5 text-white text-sm font-bold px-3.5 py-2 rounded-xl shadow-rec press"
            style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0113.5 9.375v-4.5z" />
            </svg>
            Scanner
          </button>
        </div>
      </div>

      {/* Loading skeletons */}
      {loading ? (
        <div className="px-4 py-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex h-24">
              <div className="w-24 skeleton flex-shrink-0" />
              <div className="flex-1 p-3 space-y-2">
                <div className="skeleton h-4 w-3/4 rounded-full" />
                <div className="skeleton h-3 w-1/2 rounded-full" />
                <div className="skeleton h-3 w-1/3 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : commerces.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center pt-20 px-8 text-center">
          <div className="w-24 h-24 bg-rec-50 rounded-3xl flex items-center justify-center mb-5">
            <svg className="w-12 h-12 text-rec-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z" />
            </svg>
          </div>
          <p className="text-gray-800 font-bold text-lg">Aucun commerce</p>
          <p className="text-gray-400 text-sm mt-1.5">Scannez un QR code Ordi’Space pour recruter votre premier commerce</p>
          <button
            onClick={() => router.push('/recruteur/scanner')}
            className="mt-6 px-8 py-3.5 text-white font-bold rounded-2xl shadow-rec press"
            style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
            Scanner un QR code
          </button>
        </div>
      ) : (
        <div className="px-4 py-4 space-y-3">
          {commerces.map((c, idx) => {
            const statusCfg = STATUS_CONFIG[c.status] ?? STATUS_CONFIG.inactif;
            const facadeUrl = getFacadeUrl(c);
            return (
              <button
                key={c.id}
                onClick={() => setSelected(c)}
                className="w-full bg-white rounded-2xl shadow-card border border-gray-100 overflow-hidden flex text-left press card-interactive animate-fade-in"
                style={{ animationDelay: `${idx * 0.04}s` }}>
                {/* Thumbnail */}
                <div className="w-24 h-24 flex-shrink-0 bg-gray-50 relative">
                  {facadeUrl ? (
                    <Image src={facadeUrl} alt={c.name} fill className="object-cover" sizes="96px" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                      <span className="text-2xl">{ACTIVITY_ICONS[c.activity] ?? '🏢'}</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 px-3.5 py-3 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <p className="font-bold text-gray-900 text-sm truncate">{c.name}</p>
                    <span className={`flex-shrink-0 flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${statusCfg.bg} ${statusCfg.text}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                      {statusCfg.label}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 truncate">{c.manager_name} · {c.phone}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs bg-rec-50 text-rec-600 font-medium px-2 py-0.5 rounded-full">
                      {ACTIVITY_LABELS[c.activity] ?? c.activity}
                    </span>
                    {c.qr_code && (
                      <span className="text-xs text-gray-300 font-mono truncate">{c.qr_code.qr_identifier}</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}

          {page < lastPage && (
            <button
              onClick={loadMore}
              className="w-full py-3.5 text-sm font-bold bg-white rounded-2xl border border-gray-200 text-rec-600 press shadow-sm">
              Charger plus de commerces
            </button>
          )}
        </div>
      )}

      {/* Detail bottom sheet */}
      {selected && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end" onClick={() => setSelected(null)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative bg-white rounded-t-[2rem] max-h-[88vh] overflow-y-auto animate-slide-up" onClick={e => e.stopPropagation()}>
            {/* Handle */}
            <div className="sticky top-0 bg-white pt-3 px-5 pb-4 border-b border-gray-100 z-10">
              <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0 mr-3">
                  <h2 className="font-black text-gray-900 text-lg truncate">{selected.name}</h2>
                  <p className="text-xs text-gray-400 mt-0.5">{ACTIVITY_LABELS[selected.activity] ?? selected.activity}</p>
                </div>
                <button onClick={() => setSelected(null)} className="w-9 h-9 flex items-center justify-center bg-gray-100 rounded-xl text-gray-500 press">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="px-5 py-4 pb-10 space-y-5">
              {/* Status badge */}
              {(() => {
                const cfg = STATUS_CONFIG[selected.status] ?? STATUS_CONFIG.inactif;
                return (
                  <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full ${cfg.bg} ${cfg.text}`}>
                    <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                    {cfg.label}
                  </span>
                );
              })()}

              {/* Info rows */}
              <div className="bg-gray-50 rounded-2xl divide-y divide-gray-100">
                {[
                  { label: 'Gérant', value: selected.manager_name },
                  { label: 'Téléphone', value: selected.phone },
                  ...(selected.qr_code ? [{ label: 'QR Code', value: selected.qr_code.qr_identifier, mono: true }] : []),
                  ...(selected.seller ? [{ label: 'Commerçant', value: `${selected.seller.first_name} ${selected.seller.last_name}` }] : []),
                  ...(selected.created_at_fr ? [{ label: 'Ajouté le', value: selected.created_at_fr }] : []),
                ].map((row, i) => (
                  <div key={i} className="flex items-center px-4 py-3 gap-3">
                    <p className="text-xs text-gray-400 w-20 flex-shrink-0">{row.label}</p>
                    <p className={`text-sm text-gray-900 flex-1 ${(row as { mono?: boolean }).mono ? 'font-mono text-xs' : 'font-medium'}`}>{row.value}</p>
                  </div>
                ))}
              </div>

              {/* Photos */}
              {selected.photos && selected.photos.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Photos</p>
                  <div className="grid grid-cols-2 gap-2">
                    {selected.photos.map(photo => (
                      <button key={photo.id} onClick={() => setViewPhoto(photo.url)}
                        className="relative h-36 rounded-2xl overflow-hidden bg-gray-100 press">
                        <Image src={photo.url} alt={photo.type} fill className="object-cover" sizes="160px" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                        <span className="absolute bottom-2 left-3 text-white text-xs font-bold capitalize">
                          {photo.type === 'facade' ? 'Façade' : 'Intérieur'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen photo */}
      {viewPhoto && (
        <div className="fixed inset-0 z-[60] bg-black flex items-center justify-center" onClick={() => setViewPhoto(null)}>
          <Image src={viewPhoto} alt="Photo" fill className="object-contain" sizes="100vw" />
          <button onClick={() => setViewPhoto(null)}
            className="absolute top-4 right-4 w-10 h-10 bg-black/60 backdrop-blur rounded-full flex items-center justify-center text-white press">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
