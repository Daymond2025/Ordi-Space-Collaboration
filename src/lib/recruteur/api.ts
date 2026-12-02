/**
 * API de l'espace Recruteur (système QR Commerces repris de l'app « Agent
 * terrain » Daymond). Les écrans repris attendent la forme axios de Daymond
 * (`res.data.data`, erreurs `err.response.data.message`) : cette couche la
 * reproduit au-dessus de l'API Ordi'Space (`/recruteur/*`), avec le jeton de
 * la session Ordi'Space de l'app.
 */
import { ApiRequestError, apiFetchAvecMeta } from "@/lib/api";
import { lireJetonSession } from "@/context/AuthContext";

type ReponseAxios<T> = { data: T };
type ErreurAxios = { response: { status: number; data: { message: string; errors?: Record<string, string[]> } } };

async function appel<T>(chemin: string, options: { method?: string; body?: unknown } = {}): Promise<ReponseAxios<T>> {
  try {
    const { data, meta } = await apiFetchAvecMeta<unknown>(chemin, { ...options, token: lireJetonSession() ?? undefined });
    return { data: { data, meta } as T };
  } catch (e) {
    if (e instanceof ApiRequestError) {
      const erreur: ErreurAxios = { response: { status: e.status, data: { message: e.message, errors: e.fields } } };
      throw erreur;
    }
    throw e;
  }
}

function avecParams(chemin: string, params?: Record<string, string | number | undefined>): string {
  const recherche = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([cle, valeur]) => {
    if (valeur !== undefined && valeur !== "") recherche.set(cle, String(valeur));
  });
  const qs = recherche.toString();
  return qs ? `${chemin}?${qs}` : chemin;
}

// ─── Types (identiques à l'app Daymond ; « Agent » = Recruteur) ─────────────

export interface Agent {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  status: "active" | "suspended";
}

export interface Wallet {
  instant_balance: number;
  weekly_balance: number;
  total_earned: number;
}

export interface WeeklyProgress {
  week_start: string;
  week_end: string;
  total_commerces: number;
  weekly_quota: number;
  remaining: number;
  progress_percent: number;
  estimated_payment: number;
  daily_counts: Record<string, number>;
}

export interface DashboardData {
  agent: Agent;
  wallet: Wallet;
  weekly_progress: WeeklyProgress;
  total_commerces_all_time: number;
  streak_days: number;
  badge: "bronze" | "silver" | "gold" | null;
}

export interface Commerce {
  id: number;
  name: string;
  manager_name: string;
  phone: string;
  activity: string;
  status: "actif" | "inactif" | "suspendu";
  scan_count?: number;
  qr_code?: { id: number; qr_identifier: string };
  seller?: { id: number; first_name: string; last_name: string; nom_boutique?: string } | null;
  photos?: { id: number; type: "facade" | "interior"; url: string }[];
  created_at_fr?: string;
  created_at: string;
}

export interface QrCheckResult {
  qr_code: { id: number; qr_identifier: string; status: string; public_url: string };
}

export interface AffiliateCheckResult {
  seller: { id: number; first_name: string; last_name: string; nom_boutique?: string; affiliate_link: string };
}

export interface WithdrawalRequest {
  id: number;
  amount: number;
  method: string;
  details: string;
  reference: string | null;
  status: "enattente" | "valide" | "refuse" | "annule";
  remarque: string | null;
  date: string;
}

export interface WalletResponse {
  instant_balance: number;
  weekly_balance: number;
  total_earned: number;
  weekly_progress: WeeklyProgress & { week_start: string; week_end: string };
  transactions: { id: number; type: string; amount: number; description: string; week_ref: string | null; status: string; date: string }[];
  pagination: { current_page: number; last_page: number; total: number };
  withdrawal_requests: WithdrawalRequest[];
}

// ─── Appels ─────────────────────────────────────────────────────────────────

export const dashboardApi = {
  get: () => appel<{ data: DashboardData }>("/recruteur/dashboard"),
};

export const qrApi = {
  checkQr: (qrIdentifier: string) => appel<{ data: QrCheckResult }>(`/recruteur/qr/check/${encodeURIComponent(qrIdentifier)}`),
  checkAffiliate: (affiliateLink: string) =>
    appel<{ data: AffiliateCheckResult }>("/recruteur/qr/check-affiliate", { method: "POST", body: { affiliate_link: affiliateLink } }),
  associate: (data: { qr_identifier: string; affiliate_link: string; seller_id: number }) =>
    appel("/recruteur/qr/associate", { method: "POST", body: data }),
};

export const commercesApi = {
  list: (params?: { page?: number }) =>
    appel<{ data: Commerce[]; meta: { current_page: number; last_page: number; total: number } }>(avecParams("/recruteur/commerces", params)),
  get: (id: number) => appel<{ data: Commerce }>(`/recruteur/commerces/${id}`),
  create: (formData: FormData) => appel("/recruteur/commerces", { method: "POST", body: formData }),
};

export const walletApi = {
  get: () => appel<{ data: WalletResponse }>("/recruteur/wallet"),
  withdraw: (data: { amount: number; method: string; details: string }) =>
    appel("/recruteur/wallet/withdrawal", { method: "POST", body: data }),
  cancelWithdrawal: (id: number) => appel(`/recruteur/wallet/withdrawals/${id}/annuler`, { method: "PUT" }),
};
