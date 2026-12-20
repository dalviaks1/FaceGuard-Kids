import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronRight,
  KeyRound,
  Lock,
  ScanFace,
  ShieldCheck,
  X,
  AlertCircle,
} from 'lucide-react';
import { FaceProfile, ParentAccount, PermissionItem } from '../types';
import { ASSETS } from '../data/seed';
import { extractLocalFrameSignature, generateSalt, hashSecret } from '../utils/security';

interface OnboardingWizardProps {
  initialStep?: 1 | 2 | 3;
  account: ParentAccount;
  faceProfile: FaceProfile;
  permissions: PermissionItem[];
  onClose: () => void;
  onComplete: (updates: {
    account?: ParentAccount;
    faceProfile?: FaceProfile;
    permissions?: PermissionItem[];
    childName?: string;
  }) => void;
  initialChildName: string;
}

export function OnboardingWizard({
  initialStep = 1,
  account,
  faceProfile,
  permissions,
  onClose,
  onComplete,
  initialChildName,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);

  // Step 1: Account + 6-digit PIN
  const [email, setEmail] = useState(account.email);
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [childName, setChildName] = useState(initialChildName);
  const [step1Error, setStep1Error] = useState('');

  // Step 2: Face Enrollment
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState('');
  const [scanProgress, setScanProgress] = useState(0);
  const [enrolledFace, setEnrolledFace] = useState<FaceProfile>(faceProfile);
  const [capturedThisSession, setCapturedThisSession] = useState(false);

  // Step 3: Permissions
  const [localPermissions, setLocalPermissions] = useState<PermissionItem[]>(permissions);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (step !== 2) {
      stopCamera();
      setCameraState('idle');
    }
  }, [step]);

  const startCamera = async () => {
    setCameraError('');
    setCameraState('starting');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported in this browser environment.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraState('active');
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      setCameraState('error');
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Camera permission was denied. You can continue with the sample parent profile for testing.'
      );
    }
  };

  const handleCaptureFace = () => {
    setScanProgress(10);
    let current = 10;
    const timer = window.setInterval(() => {
      current += 22;
      if (current >= 100) {
        window.clearInterval(timer);
        setScanProgress(100);
        const video = videoRef.current;
        if (video && cameraState === 'active') {
          const result = extractLocalFrameSignature(video);
          if (result) {
            setEnrolledFace({
              enrolled: true,
              enrolledAt: Date.now(),
              displayName: email.split('@')[0] || 'Parent',
              previewDataUrl: result.dataUrl,
              signature: result.signature,
              livenessRequired: true,
              source: 'camera',
            });
            setCapturedThisSession(true);
            stopCamera();
            setCameraState('idle');
            setLocalPermissions((prev) =>
              prev.map((p) => (p.id === 'camera' ? { ...p, granted: true } : p))
            );
            return;
          }
        }
        // Fallback sample enrollment
        setEnrolledFace({
          enrolled: true,
          enrolledAt: Date.now(),
          displayName: email.split('@')[0] || 'Parent',
          previewDataUrl: ASSETS.parentAvatar,
          signature: null,
          livenessRequired: true,
          source: 'sample',
        });
        setCapturedThisSession(true);
      } else {
        setScanProgress(current);
      }
    }, 180);
  };

  const handleStep1Next = async () => {
    setStep1Error('');
    if (!email.trim() || !email.includes('@')) {
      setStep1Error('Enter a valid parent email address.');
      return;
    }
    if (pin && (!/^\d{6}$/.test(pin) || pin !== confirmPin)) {
      setStep1Error('Master PIN must be exactly 6 digits and match confirmation.');
      return;
    }
    setStep(2);
  };

  const handlePermissionToggle = async (perm: PermissionItem) => {
    if (perm.id === 'camera' && !perm.granted) {
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
          s.getTracks().forEach((t) => t.stop());
        }
      } catch {
        // Still allow manual acknowledgement for sandbox testing
      }
    }
    if (perm.id === 'notifications' && !perm.granted && typeof Notification !== 'undefined') {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore sandbox denial
      }
    }
    setLocalPermissions((prev) =>
      prev.map((item) => (item.id === perm.id ? { ...item, granted: !item.granted } : item))
    );
  };

  const handleFinish = async () => {
    stopCamera();
    let updatedAccount: ParentAccount = { ...account, email: email.trim() || account.email };
    if (password.trim() || pin) {
      const salt = generateSalt();
      const newPasswordHash = password.trim()
        ? await hashSecret(password.trim(), salt)
        : account.passwordHash;
      const newPinHash = pin
        ? await hashSecret(pin, salt)
        : await hashSecret('258046', salt);
      updatedAccount = {
        ...updatedAccount,
        salt,
        passwordHash: newPasswordHash,
        pinHash: newPinHash,
        usingDefaultPin: pin ? false : account.usingDefaultPin,
      };
    }

    onComplete({
      account: updatedAccount,
      faceProfile: enrolledFace,
      permissions: localPermissions,
      childName: childName.trim() || initialChildName,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F1F3D]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-xl sm:rounded-2xl rounded-t-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-sheet-up sm:animate-fade-up">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2 className="text-lg font-display font-bold text-[#0F1F3D]">
              Parent Setup Wizard
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Step {step} of 3 · {step === 1 ? 'Account & Master PIN' : step === 2 ? 'Face Registration' : 'OS Permissions Checklist'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close setup wizard"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#0F1F3D] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress hairline */}
        <div className="grid grid-cols-3 gap-1 px-6 pt-4 shrink-0">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? 'bg-[#0F1F3D]' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-[#0F1F3D]/5 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5 text-[#0F1F3D]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F1F3D]">Secure Parent Credentials</h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Passwords and your 6-digit fallback Master PIN are hashed locally on this device using SHA-256.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-slate-700">Parent Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="parent@example.com"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F1F3D] focus:bg-white focus:border-[#0F1F3D] outline-none transition-colors"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">Child Device Label</span>
                  <input
                    type="text"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    placeholder="Leo (Age 10)"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F1F3D] focus:bg-white focus:border-[#0F1F3D] outline-none transition-colors"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">New Password (Optional)</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Keep current or update"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F1F3D] focus:bg-white focus:border-[#0F1F3D] outline-none transition-colors"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">New 6-Digit Master PIN</span>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder={account.usingDefaultPin ? 'Default: 258046' : '••••••'}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums tracking-widest text-[#0F1F3D] focus:bg-white focus:border-[#0F1F3D] outline-none transition-colors"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">Confirm Master PIN</span>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Re-enter 6 digits"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums tracking-widest text-[#0F1F3D] focus:bg-white focus:border-[#0F1F3D] outline-none transition-colors"
                  />
                </label>
              </div>

              {step1Error && (
                <div className="flex items-center gap-2 text-xs text-[#991B1B] bg-[#FEF2F2] border border-red-200 rounded-xl px-3.5 py-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{step1Error}</span>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                  <ScanFace className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F1F3D]">Local-Only Face Enrollment</h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Your facial descriptor is extracted inside this browser and stored exclusively on-device. No photos are uploaded to external servers.
                  </p>
                </div>
              </div>

              {/* Camera Enrollment Viewport */}
              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#0F1F3D] flex items-center justify-center">
                {cameraState === 'active' ? (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover -scale-x-100"
                    />
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <div className="w-44 h-56 rounded-[999px] border-2 border-emerald-400/90 relative overflow-hidden">
                        {scanProgress > 0 && scanProgress < 100 && (
                          <div className="absolute inset-x-0 h-1/2 bg-gradient-to-b from-transparent via-emerald-400/40 to-transparent animate-scan-sweep" />
                        )}
                      </div>
                    </div>
                  </>
                ) : enrolledFace.previewDataUrl ? (
                  <div className="relative w-full h-full flex flex-col items-center justify-center">
                    <img
                      src={enrolledFace.previewDataUrl}
                      alt="Enrolled parent face preview"
                      referrerPolicy="no-referrer"
                      className="w-32 h-32 rounded-full object-cover border-4 border-white/20 shadow-lg"
                    />
                    <p className="text-white text-sm font-medium mt-4">
                      {capturedThisSession ? 'New Face Profile Captured' : 'Current Enrolled Profile'}
                    </p>
                    <p className="text-slate-300 text-xs mt-1">
                      {enrolledFace.source === 'camera'
                        ? 'Live webcam signature stored locally'
                        : 'Sample parent profile active · Scan live camera to replace'}
                    </p>
                  </div>
                ) : (
                  <div className="text-center px-6">
                    <Camera className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-white font-medium">Ready to scan parent face</p>
                  </div>
                )}

                {scanProgress > 0 && scanProgress < 100 && (
                  <div className="absolute bottom-3 left-3 right-3 bg-[#0F1F3D]/85 backdrop-blur-sm text-white px-4 py-2 rounded-xl flex items-center justify-between text-xs">
                    <span>Capturing facial signature…</span>
                    <span className="font-mono tabular-nums">{scanProgress}%</span>
                  </div>
                )}
              </div>

              {cameraError && (
                <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-red-200 rounded-xl px-3.5 py-2.5">
                  {cameraError}
                </p>
              )}

              <div className="flex flex-wrap gap-2.5">
                {cameraState !== 'active' ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F1F3D] text-white text-sm font-medium hover:bg-[#1A315E] transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    {cameraState === 'starting' ? 'Opening Camera…' : 'Open Front Camera'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCaptureFace}
                    disabled={scanProgress > 0 && scanProgress < 100}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <ScanFace className="w-4 h-4" />
                    Scan &amp; Enroll Face
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setEnrolledFace({
                      enrolled: true,
                      enrolledAt: Date.now(),
                      displayName: email.split('@')[0] || 'Parent',
                      previewDataUrl: ASSETS.parentAvatar,
                      signature: null,
                      livenessRequired: true,
                      source: 'sample',
                    });
                    setCapturedThisSession(true);
                  }}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Use Sample Profile
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 pb-2">
                <div className="w-10 h-10 rounded-xl bg-[#0F1F3D]/5 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-[#0F1F3D]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F1F3D]">Required OS Permissions</h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Confirm each permission required to intercept locked apps before they open on a standalone Android or iOS device.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                {localPermissions.map((perm) => (
                  <div key={perm.id} className="p-4 flex items-center justify-between gap-4 bg-white">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#0F1F3D]">
                        <span>{perm.title}</span>
                        {!perm.required && (
                          <span className="text-xs font-normal text-slate-400">· Optional</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        {perm.description}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 mt-1">
                        {perm.platformNote}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePermissionToggle(perm)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                        perm.granted
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-[#0F1F3D] text-white hover:bg-[#1A315E]'
                      }`}
                    >
                      {perm.granted ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Granted
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Grant
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0 pb-safe">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-slate-500 hover:text-[#0F1F3D] transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
          )}

          {step === 1 && (
            <button
              type="button"
              onClick={handleStep1Next}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F1F3D] text-white text-sm font-semibold hover:bg-[#1A315E] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              Continue to Face Scan
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {step === 2 && (
            <button
              type="button"
              onClick={() => setStep(3)}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F1F3D] text-white text-sm font-semibold hover:bg-[#1A315E] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              Continue to Permissions
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {step === 3 && (
            <button
              type="button"
              onClick={handleFinish}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Save Setup
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
