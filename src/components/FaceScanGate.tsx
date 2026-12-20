import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Delete,
  Eye,
  KeyRound,
  Lock,
  ScanFace,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AppRule, FaceProfile, GlobalSettings, ParentAccount } from '../types';
import { DEFAULT_PARENT_PIN } from '../data/seed';
import { compareSignatures, extractLocalFrameSignature, hashSecret } from '../utils/security';
import { AppIconTile } from './AppIconTile';

interface FaceScanGateProps {
  app: AppRule;
  lockReasonLabel: string;
  faceProfile: FaceProfile;
  account: ParentAccount;
  settings: GlobalSettings;
  onCancel: () => void;
  onVerified: (method: 'face' | 'pin') => void;
  onBlocked: (method: 'face' | 'pin', detail: string) => void;
}

type GatePhase = 'scanning' | 'blink_prompt' | 'matching' | 'verified' | 'blocked' | 'pin';

export function FaceScanGate({
  app,
  lockReasonLabel,
  faceProfile,
  account,
  settings,
  onCancel,
  onVerified,
  onBlocked,
}: FaceScanGateProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const prevLumaRef = useRef<number | null>(null);
  const motionSamplesRef = useRef<number>(0);

  const [phase, setPhase] = useState<GatePhase>(
    settings.livenessBlinkRequired ? 'blink_prompt' : 'scanning'
  );
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNotice, setCameraNotice] = useState('');
  const [blinkDetected, setBlinkDetected] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    settings.livenessBlinkRequired
      ? 'Center your face and blink once to verify liveness'
      : 'Align your face inside the oval frame'
  );
  const [matchScore, setMatchScore] = useState<number | null>(null);

  // PIN keypad state
  const [pinDigits, setPinDigits] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinAttempts, setPinAttempts] = useState(0);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  // Boot live front camera when gate opens
  useEffect(() => {
    let cancelled = false;
    const initCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('No camera available in this browser.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setCameraActive(true);
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
          }
        });
      } catch {
        if (!cancelled) {
          setCameraActive(false);
          setCameraNotice('Live camera preview unavailable · Use test controls or Parent PIN below');
        }
      }
    };

    initCamera();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [stopCamera]);

  // Subtle live frame luminance delta monitor for blink/liveness hint when webcam is active
  useEffect(() => {
    if (!cameraActive || phase !== 'blink_prompt') return;
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const id = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || !video.videoWidth) return;
      ctx.drawImage(video, 0, 0, 48, 48);
      // Sample eye-band region
      const data = ctx.getImageData(12, 14, 24, 10).data;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      const avg = sum / (data.length / 4);
      if (prevLumaRef.current !== null && Math.abs(avg - prevLumaRef.current) > 4.2) {
        motionSamplesRef.current += 1;
        if (motionSamplesRef.current >= 2) {
          setBlinkDetected(true);
          setStatusMessage('Liveness confirmed · Verifying parent face…');
          setPhase('matching');
        }
      }
      prevLumaRef.current = avg;
    }, 280);

    return () => window.clearInterval(id);
  }, [cameraActive, phase]);

  // Evaluate local match if entering 'matching' from live blink detection
  useEffect(() => {
    if (phase !== 'matching') return;
    const timer = window.setTimeout(() => {
      if (videoRef.current && cameraActive && faceProfile.signature) {
        const current = extractLocalFrameSignature(videoRef.current);
        if (current) {
          const score = compareSignatures(faceProfile.signature, current.signature);
          const pct = Math.round(score * 100);
          setMatchScore(pct);
          if (score >= 0.84) {
            setPhase('verified');
            setStatusMessage(`Parent verified (${pct}% local match)`);
            stopCamera();
            window.setTimeout(() => onVerified('face'), 900);
            return;
          }
          setPhase('blocked');
          setStatusMessage('Face did not match enrolled parent profile');
          onBlocked('face', `Local similarity ${pct}% below threshold · App kept locked`);
          return;
        }
      }
      // If using sample profile or no webcam enrolled signature, prompt explicit confirmation
      setStatusMessage('Liveness passed · Choose verification outcome or scan enrolled face');
      setPhase('scanning');
    }, 900);

    return () => window.clearTimeout(timer);
  }, [phase, cameraActive, faceProfile.signature, onBlocked, onVerified, stopCamera]);

  const handleSimulateVerify = () => {
    setBlinkDetected(true);
    setMatchScore(96);
    setPhase('verified');
    setStatusMessage('Parent face verified · Blink liveness confirmed');
    stopCamera();
    window.setTimeout(() => onVerified('face'), 850);
  };

  const handleSimulateBlock = () => {
    setMatchScore(34);
    setPhase('blocked');
    setStatusMessage('Unrecognized face — Access denied');
    onBlocked('face', 'Unrecognized face attempted to open locked app · Liveness check completed');
  };

  const handleRetryScan = () => {
    motionSamplesRef.current = 0;
    prevLumaRef.current = null;
    setMatchScore(null);
    setBlinkDetected(false);
    setPhase(settings.livenessBlinkRequired ? 'blink_prompt' : 'scanning');
    setStatusMessage(
      settings.livenessBlinkRequired
        ? 'Center your face and blink once to verify liveness'
        : 'Align your face inside the oval frame'
    );
  };

  const handlePinDigit = async (digit: string) => {
    if (pinDigits.length >= 6) return;
    setPinError('');
    const next = pinDigits + digit;
    setPinDigits(next);

    if (next.length === 6) {
      const candidateHash = await hashSecret(next, account.salt);
      const isValid =
        (account.pinHash && candidateHash === account.pinHash) ||
        (account.usingDefaultPin && next === DEFAULT_PARENT_PIN);

      if (isValid) {
        stopCamera();
        setPhase('verified');
        setStatusMessage('Master PIN accepted · Unlocking app');
        window.setTimeout(() => onVerified('pin'), 700);
      } else {
        const attempts = pinAttempts + 1;
        setPinAttempts(attempts);
        setPinError('Incorrect Master PIN. Attempt has been logged.');
        onBlocked('pin', `Failed 6-digit Master PIN attempt (#${attempts})`);
        window.setTimeout(() => setPinDigits(''), 450);
      }
    }
  };

  const ovalRingColor =
    phase === 'verified'
      ? 'border-emerald-400'
      : phase === 'blocked'
      ? 'border-[#E14D43]'
      : blinkDetected
      ? 'border-emerald-300'
      : 'border-white/75';

  return (
    <div className="fixed inset-0 z-[60] bg-[#081326] text-white flex flex-col justify-between overflow-hidden">
      {/* Top Bar */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <AppIconTile iconKey={app.iconKey} brandColor={app.brandColor} size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-display font-bold truncate">
              {app.name} is locked
            </p>
            <p className="text-xs text-slate-300 truncate">{lockReasonLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onCancel();
          }}
          aria-label="Close lock screen and return"
          className="min-w-[44px] min-h-[44px] rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Content Area */}
      {phase === 'pin' ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-4 max-w-sm mx-auto w-full animate-fade-up">
          <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mb-4">
            <KeyRound className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-xl font-display font-bold text-center">Enter Parent PIN</h2>
          <p className="text-xs text-slate-300 text-center mt-1.5">
            6-digit fallback Master PIN to unlock {app.name}
          </p>
          {account.usingDefaultPin && (
            <p className="text-[11px] font-mono text-slate-400 mt-1.5 tabular-nums">
              Default test PIN: {DEFAULT_PARENT_PIN}
            </p>
          )}

          {/* PIN Dots */}
          <div className="flex items-center gap-3.5 my-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-transform ${
                  idx < pinDigits.length
                    ? pinError
                      ? 'bg-[#E14D43] scale-110'
                      : 'bg-white scale-110'
                    : 'bg-white/20'
                }`}
              />
            ))}
          </div>

          {pinError && (
            <p className="text-xs text-red-300 mb-4 text-center">{pinError}</p>
          )}

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-3 w-full max-w-[270px]">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handlePinDigit(digit)}
                className="h-14 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-xl font-mono font-medium transition-all cursor-pointer tabular-nums"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleRetryScan}
              className="h-14 rounded-2xl text-xs font-medium text-slate-300 hover:bg-white/10 transition-colors cursor-pointer"
            >
              Face Scan
            </button>
            <button
              type="button"
              onClick={() => handlePinDigit('0')}
              className="h-14 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-xl font-mono font-medium transition-all cursor-pointer tabular-nums"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => {
                setPinError('');
                setPinDigits((prev) => prev.slice(0, -1));
              }}
              aria-label="Delete digit"
              className="h-14 rounded-2xl flex items-center justify-center text-slate-300 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center px-5 py-2 gap-5">
          {/* Live Front Camera Oval Frame */}
          <div className="relative w-64 h-80 sm:w-72 sm:h-[340px] rounded-[999px] overflow-hidden bg-[#13264A] flex items-center justify-center shadow-2xl">
            {cameraActive ? (
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover -scale-x-100"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center bg-gradient-to-b from-[#162C54] to-[#0B1830]">
                {faceProfile.previewDataUrl ? (
                  <img
                    src={faceProfile.previewDataUrl}
                    alt="Parent camera preview fallback"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-opacity ${
                      phase === 'blocked' ? 'opacity-25 grayscale' : 'opacity-65'
                    }`}
                  />
                ) : (
                  <Camera className="w-12 h-12 text-slate-400" />
                )}
              </div>
            )}

            {/* Oval Scanning Ring & Sweep Overlay */}
            <div className={`absolute inset-0 rounded-[999px] border-[3px] transition-colors pointer-events-none ${ovalRingColor}`}>
              {(phase === 'scanning' || phase === 'blink_prompt' || phase === 'matching') && (
                <div className="absolute inset-x-0 h-1/2 bg-gradient-to-b from-transparent via-emerald-400/25 to-transparent animate-scan-sweep" />
              )}
            </div>

            {/* Verified / Blocked Center Status Scrim */}
            {phase === 'verified' && (
              <div className="absolute inset-0 bg-emerald-950/75 flex flex-col items-center justify-center gap-2 animate-fade-up">
                <CheckCircle2 className="w-14 h-14 text-emerald-400" />
                <p className="text-base font-display font-bold text-white">Parent Verified</p>
                {matchScore !== null && (
                  <p className="text-xs font-mono text-emerald-200 tabular-nums">
                    Unlocking {app.name}
                  </p>
                )}
              </div>
            )}

            {phase === 'blocked' && (
              <div className="absolute inset-0 bg-[#3B1010]/82 flex flex-col items-center justify-center gap-2 px-6 text-center animate-fade-up">
                <ShieldAlert className="w-14 h-14 text-[#E14D43]" />
                <p className="text-base font-display font-bold text-white">Access Blocked</p>
                <p className="text-xs text-red-200">
                  Attempt logged · Parent required
                </p>
              </div>
            )}
          </div>

          {/* Instruction Readout */}
          <div className="text-center max-w-sm space-y-1.5">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-white">
              {phase === 'blink_prompt' && <Eye className="w-4 h-4 text-emerald-400" />}
              {phase === 'scanning' && <ScanFace className="w-4 h-4 text-sky-300" />}
              {phase === 'matching' && <ScanFace className="w-4 h-4 text-emerald-400" />}
              {phase === 'blocked' && <Lock className="w-4 h-4 text-[#E14D43]" />}
              {phase === 'verified' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              <span>{statusMessage}</span>
            </div>

            <p className="text-xs text-slate-400">
              {cameraNotice || 'Biometric matching runs locally on-device · Photos never leave this phone'}
            </p>
          </div>

          {/* Interactive Test Controls (Always clear for preview & accessibility) */}
          {phase !== 'verified' && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-md">
              {phase === 'blocked' ? (
                <button
                  type="button"
                  onClick={handleRetryScan}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white text-[#0F1F3D] text-sm font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Try Face Scan Again
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleSimulateVerify}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {phase === 'blink_prompt' ? 'Blink & Verify Parent' : 'Verify Parent Face'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulateBlock}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E14D43]/20 hover:bg-[#E14D43]/30 border border-[#E14D43]/50 text-red-100 text-xs sm:text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <ShieldAlert className="w-4 h-4 text-[#E14D43]" />
                    Simulate Unrecognized Face
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bottom Fallback Action Bar */}
      <div className="px-6 py-4 flex items-center justify-center border-t border-white/10 shrink-0 pb-safe">
        {phase !== 'pin' && app.allowPinFallback ? (
          <button
            type="button"
            onClick={() => {
              setPinDigits('');
              setPinError('');
              setPhase('pin');
            }}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-medium text-white flex items-center gap-2 transition-colors cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            Fallback Parent PIN
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onCancel();
            }}
            className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            Return to Home Screen
          </button>
        )}
      </div>
    </div>
  );
}
