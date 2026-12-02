'use client';

import { useState, useEffect, type ReactElement } from 'react';
import { useRetour } from '@/lib/navigation';
import { useRouter } from 'next/navigation';
import { walletApi, type WalletResponse, type WithdrawalRequest } from '@/lib/recruteur/api';

function formatFcfa(n: number) {
  return n.toLocaleString('fr-FR') + ' FCFA';
}

const METHOD_LABELS: Record<string, string> = {
  mobile_money: 'Mobile Money',
  wave:         'Wave',
  cash:         'Espèces',
};

const STATUS_CONFIG: Record<WithdrawalRequest['status'], {
  label: string; bg: string; text: string; dot: string;
}> = {
  enattente: { label: 'En attente',  bg: 'bg-amber-50',  text: 'text-amber-700',  dot: 'bg-amber-400' },
  valide:    { label: 'Validée',     bg: 'bg-green-50',  text: 'text-green-700',  dot: 'bg-green-500' },
  refuse:    { label: 'Refusée',     bg: 'bg-red-50',    text: 'text-red-700',    dot: 'bg-red-400' },
  annule:    { label: 'Annulée',     bg: 'bg-gray-50',   text: 'text-gray-500',   dot: 'bg-gray-300' },
};

const TX_ICONS: Record<string, ReactElement> = {
  commission: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
  ),
  bonus: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
    </svg>
  ),
  retrait: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
    </svg>
  ),
};

// ── Withdrawal request card ────────────────────────────────────────────────────

function WithdrawalCard({
  wr,
  onCancel,
  cancelling,
}: {
  wr: WithdrawalRequest;
  onCancel: (id: number) => void;
  cancelling: number | null;
}) {
  const cfg = STATUS_CONFIG[wr.status];
  return (
    <div className={`rounded-2xl border p-4 ${cfg.bg} ${wr.status === 'enattente' ? 'border-amber-200' : wr.status === 'valide' ? 'border-green-200' : wr.status === 'refuse' ? 'border-red-200' : 'border-gray-200'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-base font-black text-gray-900">{formatFcfa(wr.amount)}</span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text} border ${wr.status === 'enattente' ? 'border-amber-200' : wr.status === 'valide' ? 'border-green-200' : wr.status === 'refuse' ? 'border-red-200' : 'border-gray-200'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
              {cfg.label}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {METHOD_LABELS[wr.method] ?? wr.method} · {wr.details}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">{wr.date}</p>
          {wr.status === 'valide' && wr.reference && (
            <p className="text-xs text-green-700 font-mono mt-1.5 bg-green-100 px-2 py-1 rounded-lg inline-block">
              Réf: {wr.reference}
            </p>
          )}
          {wr.status === 'refuse' && wr.remarque && (
            <p className="text-xs text-red-600 mt-1.5 bg-red-100 px-2 py-1 rounded-lg">
              Motif: {wr.remarque}
            </p>
          )}
        </div>
        {wr.status === 'enattente' && (
          <button
            onClick={() => onCancel(wr.id)}
            disabled={cancelling === wr.id}
            className="flex-shrink-0 text-xs text-gray-400 underline press disabled:opacity-50 mt-0.5"
          >
            {cancelling === wr.id ? '…' : 'Annuler'}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function WalletPage() {
  const router = useRouter();
  // Retour fiable même si la page a été ouverte directement (voir lib/navigation.ts).
  const retour = useRetour('/recruteur');
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [showWithdraw, setShowWithdraw] = useState(false);
  const [wForm, setWForm] = useState({ amount: '', method: 'mobile_money', details: '' });
  const [wError, setWError] = useState('');
  const [wLoading, setWLoading] = useState(false);
  const [wSuccess, setWSuccess] = useState(false);

  const [cancelling, setCancelling] = useState<number | null>(null);

  function loadWallet() {
    walletApi.get()
      .then(res => setWallet(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadWallet();
  }, [router]);

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    setWError('');
    const amount = Number(wForm.amount);
    if (!amount || amount < 500) { setWError('Montant minimum : 500 FCFA'); return; }
    if (!wForm.details.trim()) { setWError('Veuillez préciser les détails de retrait.'); return; }
    if (wallet && amount > wallet.instant_balance) { setWError('Solde insuffisant.'); return; }
    setWLoading(true);
    try {
      await walletApi.withdraw({ amount, method: wForm.method, details: wForm.details });
      setWSuccess(true);
      setShowWithdraw(false);
      setWForm({ amount: '', method: 'mobile_money', details: '' });
      loadWallet();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setWError(msg || 'Erreur lors de la demande de retrait.');
    } finally { setWLoading(false); }
  }

  async function handleCancel(id: number) {
    setCancelling(id);
    try {
      await walletApi.cancelWithdrawal(id);
      loadWallet();
    } catch {
      /* silently ignore */
    } finally { setCancelling(null); }
  }

  const progressPct = wallet?.weekly_progress
    ? Math.min((wallet.weekly_progress.total_commerces / wallet.weekly_progress.weekly_quota) * 100, 100)
    : 0;

  const hasPendingRequest = wallet?.withdrawal_requests?.some(r => r.status === 'enattente');

  return (
    <div className="min-h-screen pb-8" style={{ background: '#f8f9fa' }}>

      {/* Header gradient */}
      <div className="relative overflow-hidden px-5 pt-safe pb-10"
        style={{ background: 'linear-gradient(160deg, #0077FF 0%, #00BFFF 55%, #0b3b8c 100%)' }}>
        <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-full blur-xl pointer-events-none" />

        <div className="relative mt-4 mb-6">
          <button
            onClick={retour}
            className="mb-3 w-9 h-9 flex items-center justify-center bg-white/15 rounded-xl text-white press">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-xl font-black text-white">Mon Portefeuille</h1>
          <p className="text-white/60 text-sm mt-0.5">Gérez vos gains et retraits</p>
        </div>

        {/* Balance cards */}
        {loading ? (
          <div className="space-y-3">
            <div className="skeleton h-24 rounded-3xl" />
            <div className="grid grid-cols-2 gap-3">
              <div className="skeleton h-20 rounded-2xl" />
              <div className="skeleton h-20 rounded-2xl" />
            </div>
          </div>
        ) : (
          <div className="space-y-3 animate-slide-up">
            <div className="glass-rec rounded-3xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-2">Solde instantané</p>
                  <p className="text-3xl font-black text-white leading-tight">{wallet ? formatFcfa(wallet.instant_balance) : '0 FCFA'}</p>
                  <p className="text-white/50 text-xs mt-1.5">Disponible pour retrait</p>
                </div>
                <button
                  onClick={() => { setWError(''); setShowWithdraw(true); }}
                  disabled={!!hasPendingRequest || loading}
                  className="flex-shrink-0 flex items-center gap-1.5 bg-white/20 border border-white/25 text-white text-xs font-bold px-3.5 py-2.5 rounded-2xl press disabled:opacity-40 mt-1"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                  </svg>
                  {hasPendingRequest ? 'En attente' : 'Retrait'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-black/15 backdrop-blur rounded-2xl p-4">
                <p className="text-white/60 text-xs font-medium mb-1">Gains</p>
                <p className="text-xl font-black text-white">{wallet ? formatFcfa(wallet.weekly_balance) : '—'}</p>
              </div>
              <div className="bg-black/15 backdrop-blur rounded-2xl p-4">
                <p className="text-white/60 text-xs font-medium mb-1">Total gagné</p>
                <p className="text-xl font-black text-white">{wallet ? formatFcfa(wallet.total_earned) : '—'}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 mt-4 space-y-4">

        {/* Success banner */}
        {wSuccess && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-2xl flex items-center gap-3 shadow-sm animate-scale-in">
            <div className="w-8 h-8 bg-green-500 rounded-xl flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-sm font-medium text-green-800">Demande de retrait soumise. En attente de validation.</p>
          </div>
        )}

        {/* Pending request warning */}
        {hasPendingRequest && !wSuccess && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
            <svg className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <p className="text-sm text-amber-700">Une demande de retrait est déjà en attente de validation.</p>
          </div>
        )}

        {/* Weekly progress card */}
        {wallet?.weekly_progress && (
          <div className="bg-white rounded-3xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-bold text-gray-900">Progression semaine</p>
              <span className="text-xs font-bold text-rec-600">{formatFcfa(wallet.weekly_progress.estimated_payment)}</span>
            </div>
            <div className="flex items-center gap-3 mb-2">
              <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg, #0077FF, #00BFFF)' }} />
              </div>
              <span className="text-xs font-bold text-rec-600 w-8 text-right">{progressPct.toFixed(0)}%</span>
            </div>
            <p className="text-xs text-gray-400">
              <span className="font-bold text-gray-700">{wallet.weekly_progress.total_commerces}</span> / {wallet.weekly_progress.weekly_quota} commerces
              <span className="mx-2">·</span>
              {wallet.weekly_progress.week_start} → {wallet.weekly_progress.week_end}
            </p>
          </div>
        )}

        {/* Withdrawal requests history */}
        {wallet?.withdrawal_requests && wallet.withdrawal_requests.length > 0 && (
          <div className="bg-white rounded-3xl shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <p className="text-sm font-bold text-gray-900">Mes demandes de retrait</p>
            </div>
            <div className="p-4 space-y-3">
              {wallet.withdrawal_requests.map(wr => (
                <WithdrawalCard key={wr.id} wr={wr} onCancel={handleCancel} cancelling={cancelling} />
              ))}
            </div>
          </div>
        )}

        {/* Transactions */}
        {wallet?.transactions && wallet.transactions.length > 0 && (
          <div className="bg-white rounded-3xl shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <p className="text-sm font-bold text-gray-900">Dernières transactions</p>
            </div>
            <div className="divide-y divide-gray-50">
              {wallet.transactions.map((tx) => {
                const isDebit = tx.type === 'retrait';
                const icon = TX_ICONS[tx.type] ?? TX_ICONS.commission;
                return (
                  <div key={tx.id} className="flex items-center gap-4 px-5 py-3.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isDebit ? 'bg-red-50 text-red-400' : 'bg-rec-50 text-rec-500'}`}>
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{tx.description || tx.type}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{tx.date}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${isDebit ? 'text-red-500' : 'text-green-500'}`}>
                        {isDebit ? '−' : '+'}{formatFcfa(tx.amount)}
                      </p>
                      {tx.status && (
                        <span className={`text-[10px] font-medium ${tx.status === 'paid' ? 'text-green-400' : tx.status === 'pending' ? 'text-amber-400' : 'text-gray-400'}`}>
                          {tx.status === 'paid' ? 'Payé' : tx.status === 'pending' ? 'En attente' : tx.status}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* Withdraw bottom sheet */}
      {showWithdraw && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end" onClick={() => setShowWithdraw(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative bg-white rounded-t-[2rem] px-5 pt-6 pb-10 shadow-2xl animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-5" />
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-black text-gray-900">Demande de retrait</h3>
              <button onClick={() => setShowWithdraw(false)}
                className="w-9 h-9 flex items-center justify-center bg-gray-100 rounded-xl text-gray-500 press">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {wError && (
              <div className="mb-4 p-3.5 bg-red-50 border border-red-100 rounded-2xl text-sm text-red-600">{wError}</div>
            )}

            <form onSubmit={handleWithdraw} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Montant (FCFA)</label>
                <input
                  type="number"
                  value={wForm.amount}
                  onChange={e => setWForm(f => ({ ...f, amount: e.target.value }))}
                  placeholder="ex: 2500"
                  min={500}
                  max={wallet?.instant_balance}
                  className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl text-sm font-medium focus:border-rec-400 focus:bg-white transition-all"
                />
                <p className="text-xs text-gray-400 mt-1.5 pl-1">
                  Disponible : <span className="font-bold text-rec-600">{wallet ? formatFcfa(wallet.instant_balance) : '—'}</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Méthode</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'mobile_money', label: 'Mobile Money' },
                    { value: 'wave',         label: 'Wave' },
                    { value: 'cash',         label: 'Espèces' },
                  ].map(opt => (
                    <button key={opt.value} type="button"
                      onClick={() => setWForm(f => ({ ...f, method: opt.value }))}
                      className={`py-3 rounded-2xl text-xs font-bold border-2 transition-all press ${
                        wForm.method === opt.value
                          ? 'border-rec-400 bg-rec-50 text-rec-600'
                          : 'border-gray-100 bg-gray-50 text-gray-500'
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Détails du compte</label>
                <input
                  type="text"
                  value={wForm.details}
                  onChange={e => setWForm(f => ({ ...f, details: e.target.value }))}
                  placeholder={wForm.method === 'mobile_money' ? 'ex: Orange Money 0701234567' : wForm.method === 'wave' ? 'ex: Wave 0701234567' : 'ex: Récupérer au bureau'}
                  className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl text-sm font-medium focus:border-rec-400 focus:bg-white transition-all"
                />
              </div>

              <button
                type="submit" disabled={wLoading}
                className="w-full py-4 text-white font-bold rounded-2xl disabled:opacity-50 press"
                style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
                {wLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Envoi…
                  </span>
                ) : 'Envoyer la demande'}
              </button>
            </form>
            <div className="h-4" />
          </div>
        </div>
      )}

    </div>
  );
}