'use client';

import { useState, useRef, useEffect, useCallback, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { qrApi, type QrCheckResult, type AffiliateCheckResult } from '@/lib/recruteur/api';
type Step = 'qr_scan' | 'qr_preview' | 'affiliate_scan' | 'confirm' | 'done';

interface ScanState {
  step: Step;
  qrData: QrCheckResult['qr_code'] | null;
  sellerData: AffiliateCheckResult['seller'] | null;
}

const STEPS = ['QR Affiche', 'Code commerçant', 'Confirmation'];

export default function ScannerPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number>(0);

  const [state, setState] = useState<ScanState>({ step: 'qr_scan', qrData: null, sellerData: null });
  const [manualInput, setManualInput] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState(false);

  // Scanner enhancements
  const [torchOn, setTorchOn] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [zoomCapabilities, setZoomCapabilities] = useState<{ min: number; max: number } | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);

  useEffect(() => {
  }, [router]);

  const stopCamera = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
    setTorchOn(false);
    setZoomLevel(1);
    setZoomCapabilities(null);
    setTorchSupported(false);
  }, []);

  const vibrate = useCallback((pattern: number[]) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  }, []);

  const processFrame = useCallback(async function boucle(onDecode: (text: string) => void) {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== 4) {
      animFrameRef.current = requestAnimationFrame(() => boucle(onDecode));
      return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    try {
      const jsQR = (await import('jsqr')).default;
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (code?.data) {
        stopCamera();
        vibrate([80, 40, 80]); // haptic double-pulse
        onDecode(code.data);
        return;
      }
    } catch { /* continue */ }
    animFrameRef.current = requestAnimationFrame(() => boucle(onDecode));
  }, [stopCamera, vibrate]);

  const applyTrackSettings = useCallback(async (stream: MediaStream, zoom: number, torch: boolean) => {
    const track = stream.getVideoTracks()[0];
    if (!track) return;

    const capabilities = track.getCapabilities() as MediaTrackCapabilities & {
      zoom?: { min: number; max: number; step: number };
      torch?: boolean;
    };

    const advanced: Record<string, unknown> = {};

    if (capabilities.zoom) {
      setZoomCapabilities({ min: capabilities.zoom.min, max: capabilities.zoom.max });
      advanced.zoom = Math.max(capabilities.zoom.min, Math.min(capabilities.zoom.max, zoom));
    }

    if (capabilities.torch !== undefined) {
      setTorchSupported(true);
      advanced.torch = torch;
    }

    if (Object.keys(advanced).length > 0) {
      try {
        await track.applyConstraints({ advanced: [advanced] });
      } catch { /* device may not support */ }
    }
  }, []);

  const startCamera = useCallback(async (onDecode: (text: string) => void) => {
    setCameraError(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      await applyTrackSettings(stream, 1, false);
      setScanning(true);
      processFrame(onDecode);
    } catch {
      setCameraError(true);
      setShowManual(true);
    }
  }, [processFrame, applyTrackSettings]);

  const toggleTorch = useCallback(async () => {
    if (!streamRef.current || !torchSupported) return;
    const newState = !torchOn;
    setTorchOn(newState);
    await applyTrackSettings(streamRef.current, zoomLevel, newState);
  }, [torchOn, torchSupported, zoomLevel, applyTrackSettings]);

  const handleZoom = useCallback(async (value: number) => {
    setZoomLevel(value);
    if (streamRef.current) {
      await applyTrackSettings(streamRef.current, value, torchOn);
    }
  }, [torchOn, applyTrackSettings]);

  useEffect(() => { return () => stopCamera(); }, [stopCamera]);

  function extractQrIdentifier(raw: string): string {
    try {
      const url = new URL(raw);
      const parts = url.pathname.split('/').filter(Boolean);
      return parts[parts.length - 1] || raw;
    } catch { return raw.trim(); }
  }

  async function handleQrScanned(raw: string) {
    setError(''); setLoading(true);
    try {
      const identifier = extractQrIdentifier(raw);
      const res = await qrApi.checkQr(identifier);
      setState(s => ({ ...s, qrData: res.data.data.qr_code, step: 'qr_preview' }));
      setManualInput(''); setShowManual(false);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'QR code invalide ou déjà utilisé.');
      vibrate([300]);
    } finally { setLoading(false); }
  }

  async function handleAffiliateScanned(raw: string) {
    setError(''); setLoading(true);
    try {
      const res = await qrApi.checkAffiliate(raw);
      setState(s => ({ ...s, sellerData: res.data.data.seller, step: 'confirm' }));
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Code de parrainage introuvable.');
      vibrate([300]);
    } finally { setLoading(false); }
  }

  async function handleConfirm() {
    if (!state.qrData || !state.sellerData) return;
    setError(''); setLoading(true);
    try {
      await qrApi.associate({
        qr_identifier: state.qrData.qr_identifier,
        affiliate_link: state.sellerData.affiliate_link,
        seller_id: state.sellerData.id,
      });
      vibrate([100, 50, 200]);
      setState(s => ({ ...s, step: 'done' }));
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || "Erreur lors de l'association.");
    } finally { setLoading(false); }
  }

  function reset() {
    stopCamera();
    setState({ step: 'qr_scan', qrData: null, sellerData: null });
    setManualInput(''); setShowManual(false); setError('');
  }

  const stepIndex = (state.step === 'qr_scan') ? 0
    : (state.step === 'qr_preview' || state.step === 'affiliate_scan') ? 1
    : state.step === 'confirm' ? 2 : 3;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#0f0f1a' }}>

      {/* Header */}
      <div className="relative flex items-center h-14 px-4 border-b border-white/5">
        <button onClick={() => router.push('/recruteur')} className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/8 text-white/70 press mr-3">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-white font-bold flex-1">Scanner QR</h1>
        {loading && (
          <div className="w-5 h-5 border-2 border-rec-500 border-t-transparent rounded-full animate-spin" />
        )}
      </div>

      {/* Step indicator */}
      {state.step !== 'done' && (
        <div className="flex items-center px-5 py-4">
          {STEPS.map((label, i) => (
            <Fragment key={i}>
              <div className="flex flex-col items-center gap-1.5">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                  i < stepIndex ? 'bg-green-500 text-white' :
                  i === stepIndex ? 'text-white' : 'bg-white/10 text-white/30'
                }`} style={i === stepIndex ? { background: 'linear-gradient(135deg, #0077FF, #00BFFF)' } : {}}>
                  {i < stepIndex ? (
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : i + 1}
                </div>
                <span className={`text-[10px] font-medium transition-colors ${i === stepIndex ? 'text-rec-400' : i < stepIndex ? 'text-green-400' : 'text-white/30'}`}>
                  {label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-px mx-2 mb-4 transition-colors duration-500 ${i < stepIndex ? 'bg-green-500' : 'bg-white/10'}`} />
              )}
            </Fragment>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mx-4 mb-2 p-3.5 bg-red-500/15 border border-red-500/30 rounded-2xl text-sm text-red-300 flex items-center gap-2 animate-scale-in">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          {error}
        </div>
      )}

      {/* ── DONE ───────────────────────────────────────────────────────── */}
      {state.step === 'done' && (
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6 animate-fade-in">
          <div className="relative">
            <div className="w-28 h-28 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)' }}>
              <svg className="w-14 h-14 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="absolute inset-0 rounded-full bg-green-500/20 animate-ping" />
          </div>
          <div>
            <p className="text-2xl font-black text-white mb-2">Association réussie !</p>
            <p className="text-white/50 text-sm">
              Le QR code <span className="font-mono text-rec-400">{state.qrData?.qr_identifier}</span> est associé à{' '}
              <span className="text-white font-semibold">{state.sellerData?.nom_boutique || `${state.sellerData?.first_name} ${state.sellerData?.last_name}`}</span>.
            </p>
            <div className="mt-3 inline-flex items-center gap-2 bg-green-500/15 border border-green-500/30 px-4 py-2 rounded-full">
              <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-green-400 text-sm font-bold">+100 FCFA à l’enregistrement du commerce</span>
            </div>
          </div>
          <div className="w-full flex flex-col gap-3">
            <button
              onClick={() => router.push('/recruteur/commerce/nouveau?qr_code_id=' + state.qrData?.id + '&seller_id=' + state.sellerData?.id)}
              className="w-full py-4 text-white font-bold rounded-2xl shadow-rec press"
              style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
              Enregistrer le commerce
            </button>
            <button onClick={reset} className="w-full py-3.5 bg-white/8 text-white/70 font-medium rounded-2xl press border border-white/10">
              Scanner un autre QR
            </button>
          </div>
        </div>
      )}

      {/* ── QR PREVIEW ─────────────────────────────────────────────────── */}
      {state.step === 'qr_preview' && state.qrData && (
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6 animate-fade-in">
          {/* Checkmark */}
          <div className="relative">
            <div className="w-24 h-24 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)' }}>
              <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="absolute inset-0 rounded-full bg-green-500/25 animate-ping" />
          </div>

          {/* QR info */}
          <div>
            <p className="text-white/60 text-sm font-medium mb-1">QR code scanné</p>
            <p className="text-white text-2xl font-black font-mono tracking-wider mb-3">{state.qrData.qr_identifier}</p>
            <div className="inline-flex items-center gap-2 bg-green-500/15 border border-green-500/30 px-4 py-2 rounded-full">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-green-300 text-sm font-semibold">
                {state.qrData.status === 'configure' ? 'Configuré' : state.qrData.status === 'actif' ? 'Actif' : state.qrData.status}
              </span>
            </div>
          </div>

          {/* CTA */}
          <div className="w-full flex flex-col gap-3">
            <button
              onClick={() => { setState(s => ({ ...s, step: 'affiliate_scan' })); setError(''); }}
              className="w-full py-4 text-white font-bold rounded-2xl press"
              style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
              Continuer — Scanner le code du commerçant
            </button>
            <button onClick={reset} className="w-full py-3.5 bg-white/8 text-white/60 font-medium rounded-2xl press border border-white/10 text-sm">
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* ── CONFIRM ────────────────────────────────────────────────────── */}
      {state.step === 'confirm' && state.qrData && state.sellerData && (
        <div className="flex-1 flex flex-col px-4 pt-4 gap-4 animate-slide-up">
          <p className="text-white font-bold text-lg">Confirmer l&apos;association</p>
          <div className="bg-white/5 border border-white/10 rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5z" />
                </svg>
              </div>
              <div>
                <p className="text-white/50 text-xs font-medium uppercase tracking-wider">QR Code</p>
                <p className="text-white font-mono font-bold">{state.qrData.qr_identifier}</p>
              </div>
            </div>
            <div className="h-px bg-white/8" />
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-500/20 border border-purple-500/30 rounded-2xl flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-purple-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
              </div>
              <div>
                <p className="text-white/50 text-xs font-medium uppercase tracking-wider">Commerçant</p>
                <p className="text-white font-bold">{state.sellerData.first_name} {state.sellerData.last_name}</p>
                {state.sellerData.nom_boutique && <p className="text-white/50 text-xs mt-0.5">{state.sellerData.nom_boutique}</p>}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 mt-auto pb-4">
            <button onClick={handleConfirm} disabled={loading}
              className="w-full py-4 text-white font-bold rounded-2xl disabled:opacity-50 press"
              style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Association…
                </span>
              ) : "Confirmer l'association"}
            </button>
            <button onClick={() => setState(s => ({ ...s, step: 'affiliate_scan', sellerData: null }))}
              className="w-full py-3.5 bg-white/5 text-white/50 font-medium rounded-2xl text-sm press border border-white/10">
              Rescanner le code du commerçant
            </button>
          </div>
        </div>
      )}

      {/* ── SCAN STEPS ─────────────────────────────────────────────────── */}
      {(state.step === 'qr_scan' || state.step === 'affiliate_scan') && (
        <div className="flex-1 flex flex-col">
          {/* Instruction */}
          <div className="px-4 py-3">
            <p className="text-white font-bold">
              {state.step === 'qr_scan' ? "Scannez le QR code sur l'affiche" : "Scannez le code de parrainage du commerçant"}
            </p>
            <p className="text-white/40 text-xs mt-1">
              {state.step === 'qr_scan'
                ? "Pointez la caméra vers le QR code imprimé sur l'affiche Ordi’Space"
                : "Demandez au commerçant son code de parrainage Ordi’Space (Profil › Portefeuille), puis scannez-le ou saisissez-le"}
            </p>
            {state.step === 'affiliate_scan' && state.qrData && (
              <div className="mt-2 inline-flex items-center gap-2 bg-green-500/15 border border-green-500/30 px-3 py-1.5 rounded-full">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                <span className="text-green-300 text-xs font-mono font-medium">{state.qrData.qr_identifier}</span>
              </div>
            )}
          </div>

          {/* Camera viewfinder */}
          <div className="relative flex-1 mx-4 mb-1 rounded-3xl overflow-hidden bg-black min-h-64">
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
            <canvas ref={canvasRef} className="hidden" />

            {/* Viewfinder overlay */}
            {scanning && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="absolute inset-0 bg-black/40" />
                <div className="relative z-10 w-60 h-60">
                  {[
                    'top-0 left-0 border-t-[3px] border-l-[3px] rounded-tl-2xl',
                    'top-0 right-0 border-t-[3px] border-r-[3px] rounded-tr-2xl',
                    'bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl-2xl',
                    'bottom-0 right-0 border-b-[3px] border-r-[3px] rounded-br-2xl',
                  ].map((cls, i) => (
                    <div key={i} className={`absolute w-10 h-10 ${cls}`} style={{ borderColor: '#0077FF' }} />
                  ))}
                  <div className="absolute inset-x-2 top-1/2 h-0.5 animate-scan-line"
                    style={{ background: 'linear-gradient(90deg, transparent, #0077FF, transparent)' }} />
                </div>
              </div>
            )}

            {/* Flash + Zoom controls — visible quand caméra active */}
            {scanning && (
              <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-4 z-20 pointer-events-auto">
                {/* Flash */}
                {torchSupported && (
                  <button
                    onClick={toggleTorch}
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-all press ${
                      torchOn ? 'bg-yellow-400 text-black shadow-lg' : 'bg-black/50 text-white/70 border border-white/20'
                    }`}
                    title={torchOn ? 'Flash allumé' : 'Activer le flash'}
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                    </svg>
                  </button>
                )}

                {/* Zoom slider */}
                {zoomCapabilities && (
                  <div className="flex items-center gap-2 bg-black/50 border border-white/20 rounded-full px-4 py-2">
                    <svg className="w-3.5 h-3.5 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                      type="range"
                      min={zoomCapabilities.min}
                      max={zoomCapabilities.max}
                      step={0.1}
                      value={zoomLevel}
                      onChange={e => handleZoom(parseFloat(e.target.value))}
                      className="w-28 h-1 accent-blue-500 cursor-pointer"
                    />
                    <span className="text-white/60 text-xs w-8">{zoomLevel.toFixed(1)}×</span>
                  </div>
                )}
              </div>
            )}

            {/* Camera error */}
            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-center px-6">
                <svg className="w-14 h-14 text-white/20 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <p className="text-white/50 text-sm">Caméra inaccessible</p>
                <p className="text-white/30 text-xs mt-1">Utilisez la saisie manuelle</p>
              </div>
            )}

            {/* Start button */}
            {!scanning && !cameraError && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                <button
                  onClick={() => startCamera(state.step === 'qr_scan' ? handleQrScanned : handleAffiliateScanned)}
                  className="flex flex-col items-center gap-3 press">
                  <div className="w-20 h-20 rounded-full flex items-center justify-center shadow-rec"
                    style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
                    <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <span className="text-white font-medium text-sm">Démarrer la caméra</span>
                </button>
              </div>
            )}
          </div>

          {/* Manual input */}
          <div className="px-4 pb-4 pt-2">
            <button
              onClick={() => setShowManual(v => !v)}
              className="flex items-center gap-1.5 text-rec-400 text-sm font-medium mb-2 press">
              <svg className={`w-4 h-4 transition-transform ${showManual ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
              {showManual ? 'Masquer la saisie manuelle' : 'Saisie manuelle'}
            </button>
            {showManual && (
              <div className="flex gap-2 animate-scale-in">
                <input
                  type="text"
                  value={manualInput}
                  onChange={e => setManualInput(e.target.value)}
                  placeholder={state.step === 'qr_scan' ? 'Identifiant QR...' : 'Code de parrainage (ex. ACHAT-KO-2026)'}
                  className="flex-1 px-4 py-3 bg-white/5 text-white border border-white/10 rounded-2xl text-sm focus:outline-none focus:border-rec-500 placeholder:text-white/30"
                />
                <button
                  onClick={() => {
                    if (!manualInput.trim()) return;
                    if (state.step === 'qr_scan') handleQrScanned(manualInput.trim());
                    else handleAffiliateScanned(manualInput.trim());
                  }}
                  disabled={loading || !manualInput.trim()}
                  className="px-5 py-3 text-white font-bold rounded-2xl text-sm disabled:opacity-40 press"
                  style={{ background: 'linear-gradient(135deg, #0077FF, #00BFFF)' }}>
                  OK
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}