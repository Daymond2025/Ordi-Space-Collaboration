'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRetour } from '@/lib/navigation';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { commercesApi } from '@/lib/recruteur/api';

function ConfettiCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const COLORS = ['#0077FF', '#00BFFF', '#22c55e', '#a855f7', '#ffffff', '#facc15'];
    type Particle = { x: number; y: number; vx: number; vy: number; size: number; color: string; rot: number; vrot: number; shape: 'rect' | 'circle' };
    const particles: Particle[] = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: -10 - Math.random() * 200,
      vx: (Math.random() - 0.5) * 3,
      vy: 2 + Math.random() * 4,
      size: 6 + Math.random() * 8,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      shape: Math.random() > 0.4 ? 'rect' : 'circle',
    }));

    let raf: number;
    function draw() {
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.rot += p.vrot; p.vy += 0.06;
        ctx!.save();
        ctx!.translate(p.x, p.y);
        ctx!.rotate(p.rot);
        ctx!.fillStyle = p.color;
        ctx!.globalAlpha = p.y > canvas!.height * 0.85 ? Math.max(0, 1 - (p.y - canvas!.height * 0.85) / (canvas!.height * 0.15)) : 1;
        if (p.shape === 'rect') ctx!.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        else { ctx!.beginPath(); ctx!.arc(0, 0, p.size / 2, 0, Math.PI * 2); ctx!.fill(); }
        ctx!.restore();
      });
      if (particles.some(p => p.y < canvas!.height + 20)) raf = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-50" />;
}

const ACTIVITIES = [
  { value: 'boutique', label: 'Boutique', icon: '' },
  { value: 'magasin', label: 'Magasin', icon: '' },
  { value: 'restaurant', label: 'Restaurant', icon: '' },
  { value: 'mobile_money', label: 'Mobile Money', icon: '' },
  { value: 'cybercafe', label: 'Cybercafé', icon: '' },
  { value: 'pharmacie', label: 'Pharmacie', icon: '' },
  { value: 'salon', label: 'Salon', icon: '' },
  { value: 'librairie', label: 'Librairie', icon: '' },
  { value: 'autres', label: 'Autres', icon: '' },
];

function NouveauCommerceForm() {
  const router = useRouter();
  // Retour fiable même si la page a été ouverte directement (voir lib/navigation.ts).
  const retour = useRetour('/recruteur/scanner');
  const searchParams = useSearchParams();
  const qrCodeId = searchParams.get('qr_code_id');
  const sellerId = searchParams.get('seller_id');

  const [form, setForm] = useState({ name: '', manager_name: '', phone: '', activity: '' });
  const [facadePreview, setFacadePreview] = useState<string | null>(null);
  const [interiorPreview, setInteriorPreview] = useState<string | null>(null);
  const [facadeFile, setFacadeFile] = useState<File | null>(null);
  const [interiorFile, setInteriorFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'done' | 'denied'>('idle');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);

  const facadeInputRef = useRef<HTMLInputElement>(null);
  const interiorInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!navigator.geolocation) return;
    // Position GPS demandée à l'ouverture du formulaire (logique reprise de Daymond).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- indicateur « localisation en cours » avant l'appel asynchrone
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setGpsStatus('done');
      },
      () => setGpsStatus('denied'),
      { timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  function handlePhoto(type: 'facade' | 'interior', file: File) {
    const url = URL.createObjectURL(file);
    if (type === 'facade') { setFacadeFile(file); setFacadePreview(url); }
    else { setInteriorFile(file); setInteriorPreview(url); }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    const newErrors: Record<string, string> = {};
    if (!form.name.trim()) newErrors.name = 'Nom requis';
    if (!form.manager_name.trim()) newErrors.manager_name = 'Gérant requis';
    if (!form.phone.trim()) newErrors.phone = 'Téléphone requis';
    if (!form.activity) newErrors.activity = 'Activité requise';
    if (!facadeFile) newErrors.photo_facade = 'Photo façade requise';
    if (!interiorFile) newErrors.photo_interior = 'Photo intérieur requise';
    if (Object.keys(newErrors).length) { setErrors(newErrors); return; }

    setLoading(true);
    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('manager_name', form.manager_name.trim());
    fd.append('phone', form.phone.trim());
    fd.append('activity', form.activity);
    if (qrCodeId) fd.append('qr_code_id', qrCodeId);
    if (sellerId) fd.append('seller_id', sellerId);
    if (facadeFile) fd.append('photo_facade', facadeFile);
    if (interiorFile) fd.append('photo_interior', interiorFile);
    if (coords) {
      fd.append('latitude', String(coords.latitude));
      fd.append('longitude', String(coords.longitude));
    }

    try {
      await commercesApi.create(fd);
      setSuccess(true);
    } catch (err: unknown) {
      const apiErrors = (err as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } })?.response?.data;
      if (apiErrors?.errors) {
        const flat: Record<string, string> = {};
        Object.entries(apiErrors.errors).forEach(([k, v]) => { flat[k] = v[0]; });
        setErrors(flat);
      } else {
        setErrors({ general: apiErrors?.message || "Erreur lors de l'enregistrement." });
      }
    } finally { setLoading(false); }
  }

  if (success) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center gap-6 animate-fade-in"
        style={{ background: 'linear-gradient(160deg, #0077FF 0%, #00BFFF 50%, #1a1a2e 100%)' }}>
        <ConfettiCanvas />
        <div className="relative">
          <div className="w-28 h-28 bg-white rounded-full flex items-center justify-center shadow-rec-lg">
            <svg className="w-14 h-14 text-rec-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div className="absolute inset-0 rounded-full bg-white/20 animate-ping" />
        </div>
        <div>
          <p className="text-2xl font-black text-white mb-2">Commerce enregistré !</p>
          <p className="text-white/70 text-sm">
            <span className="font-bold text-white">{form.name}</span> a été ajouté avec succès.
          </p>
          <div className="mt-3 inline-flex items-center gap-2 bg-green-500/20 border border-green-400/30 px-4 py-2 rounded-full">
            <svg className="w-4 h-4 text-green-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-green-300 font-bold text-sm">+100 FCFA crédités</span>
          </div>
        </div>
        <div className="w-full flex flex-col gap-3">
          <button
            onClick={() => router.push('/recruteur/scanner')}
            className="w-full py-4 bg-white text-rec-600 font-bold rounded-2xl shadow-rec-lg press">
            Scanner un autre QR code
          </button>
          <button
            onClick={() => router.push('/recruteur/commerces')}
            className="w-full py-3.5 bg-white/15 text-white font-medium rounded-2xl press border border-white/20">
            Voir mes commerces
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-sm">
        <div className="flex items-center h-14 px-4 gap-3">
          <button onClick={retour}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-gray-100 text-gray-600 press">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-base font-bold text-gray-900 flex-1">Nouveau commerce</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="px-4 py-5 space-y-5 pb-10">

        {errors.general && (
          <div className="p-3.5 bg-red-50 border border-red-100 rounded-2xl text-sm text-red-600 animate-scale-in">
            {errors.general}
          </div>
        )}

        {/* QR context badge */}
        {(qrCodeId || sellerId) && (
          <div className="flex items-center gap-2 p-3.5 bg-rec-50 border border-rec-200 rounded-2xl">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-rec-800">Association QR active</p>
              <div className="flex flex-wrap gap-1.5 mt-0.5">
                {qrCodeId && <span className="text-xs bg-white border border-rec-200 text-rec-600 px-2 py-0.5 rounded-full font-medium">QR #{qrCodeId}</span>}
                {sellerId && <span className="text-xs bg-white border border-purple-200 text-purple-600 px-2 py-0.5 rounded-full font-medium">Commerçant #{sellerId}</span>}
              </div>
            </div>
          </div>
        )}

        {/* GPS status */}
        <div className={`flex items-center gap-3 p-3.5 rounded-2xl border ${
          gpsStatus === 'done'
            ? 'bg-green-50 border-green-200'
            : gpsStatus === 'denied'
            ? 'bg-gray-50 border-gray-200'
            : 'bg-blue-50 border-blue-200'
        }`}>
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
            gpsStatus === 'done' ? 'bg-green-500' : gpsStatus === 'denied' ? 'bg-gray-400' : 'bg-blue-500'
          }`}>
            {gpsStatus === 'loading' ? (
              <svg className="w-4 h-4 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-bold ${
              gpsStatus === 'done' ? 'text-green-700' : gpsStatus === 'denied' ? 'text-gray-500' : 'text-blue-700'
            }`}>
              {gpsStatus === 'done' ? 'Position GPS capturée' : gpsStatus === 'denied' ? 'GPS non disponible' : 'Capture GPS en cours…'}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {gpsStatus === 'done' && coords
                ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`
                : gpsStatus === 'denied'
                ? 'Commerce enregistré sans géolocalisation'
                : 'Permet de localiser ce commerce sur la carte'}
            </p>
          </div>
          {gpsStatus === 'denied' && (
            <button
              type="button"
              onClick={() => {
                setGpsStatus('loading');
                navigator.geolocation?.getCurrentPosition(
                  (pos) => { setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }); setGpsStatus('done'); },
                  () => setGpsStatus('denied'),
                  { timeout: 10000 }
                );
              }}
              className="text-xs text-gray-500 underline flex-shrink-0 press"
            >
              Réessayer
            </button>
          )}
        </div>

        {/* Nom */}
        <FieldGroup label="Nom du commerce" error={errors.name} required>
          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z" />
              </svg>
            </div>
            <input type="text" value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="ex: Boutique Chez Mamadou"
              className={`w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 rounded-2xl text-sm font-medium focus:bg-white transition-all ${errors.name ? 'border-red-400' : 'border-gray-100 focus:border-rec-400'}`} />
          </div>
        </FieldGroup>

        {/* Gérant */}
        <FieldGroup label="Nom du gérant" error={errors.manager_name} required>
          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
            </div>
            <input type="text" value={form.manager_name}
              onChange={e => setForm(f => ({ ...f, manager_name: e.target.value }))}
              placeholder="ex: Kouassi Jean"
              className={`w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 rounded-2xl text-sm font-medium focus:bg-white transition-all ${errors.manager_name ? 'border-red-400' : 'border-gray-100 focus:border-rec-400'}`} />
          </div>
        </FieldGroup>

        {/* Téléphone */}
        <FieldGroup label="Téléphone" error={errors.phone} required>
          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
              </svg>
            </div>
            <input type="tel" value={form.phone}
              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              placeholder="ex: 0701234567"
              className={`w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 rounded-2xl text-sm font-medium focus:bg-white transition-all ${errors.phone ? 'border-red-400' : 'border-gray-100 focus:border-rec-400'}`} />
          </div>
        </FieldGroup>

        {/* Activité */}
        <FieldGroup label="Type d'activité" error={errors.activity} required>
          <div className="grid grid-cols-3 gap-2">
            {ACTIVITIES.map(act => (
              <button key={act.value} type="button"
                onClick={() => setForm(f => ({ ...f, activity: act.value }))}
                className={`flex flex-col items-center gap-1.5 py-3 rounded-2xl text-xs font-bold border-2 transition-all press ${
                  form.activity === act.value
                    ? 'border-rec-400 bg-rec-50 text-rec-700'
                    : 'border-gray-100 bg-white text-gray-500'
                }`}>
                <span className="text-xl">{act.icon}</span>
                <span>{act.label}</span>
              </button>
            ))}
          </div>
        </FieldGroup>

        {/* Photos */}
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">
            Photos <span className="text-rec-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {([
              { type: 'facade' as const, label: 'Façade extérieure', preview: facadePreview, ref: facadeInputRef, error: errors.photo_facade },
              { type: 'interior' as const, label: 'Intérieur', preview: interiorPreview, ref: interiorInputRef, error: errors.photo_interior },
            ]).map(photo => (
              <div key={photo.type}>
                <p className="text-xs text-gray-400 font-medium mb-1.5">{photo.label}</p>
                <button type="button" onClick={() => photo.ref.current?.click()}
                  className={`w-full h-36 rounded-2xl border-2 border-dashed overflow-hidden flex items-center justify-center relative press transition-colors ${
                    photo.error ? 'border-red-300 bg-red-50' : photo.preview ? 'border-rec-300 bg-white' : 'border-gray-200 bg-gray-50'
                  }`}>
                  {photo.preview ? (
                    <>
                      <Image src={photo.preview} alt={photo.label} width={200} height={144} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                        <span className="text-white text-xs font-medium bg-black/50 px-2 py-1 rounded-lg">Changer</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-gray-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                      </svg>
                      <span className="text-xs">Prendre photo</span>
                    </div>
                  )}
                </button>
                <input ref={photo.ref} type="file" accept="image/*" capture="environment" className="hidden"
                  onChange={e => { if (e.target.files?.[0]) handlePhoto(photo.type, e.target.files[0]); }} />
                {photo.error && <p className="mt-1 text-xs text-red-500">{photo.error}</p>}
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit" disabled={loading}
          className="w-full py-4 text-white font-bold text-base rounded-2xl shadow-rec press disabled:opacity-50 mt-2"
          style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Enregistrement…
            </span>
          ) : 'Enregistrer le commerce'}
        </button>
      </form>
    </div>
  );
}

function FieldGroup({ label, error, required, children }: { label: string; error?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">
        {label} {required && <span className="text-rec-500">*</span>}
      </label>
      {children}
      {error && <p className="mt-1.5 text-xs text-red-500 pl-1">{error}</p>}
    </div>
  );
}

export default function NouveauCommercePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-4 border-rec-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <NouveauCommerceForm />
    </Suspense>
  );
}
