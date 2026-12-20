import { useState } from 'react';
import {
  Check,
  ChevronRight,
  KeyRound,
  Lock,
  Rocket,
  RotateCcw,
  ScanFace,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { FaceProfile, GlobalSettings, ParentAccount, PermissionItem } from '../types';
import { ASSETS, DEFAULT_PARENT_PIN } from '../data/seed';
import { ToggleSwitch } from './ToggleSwitch';
import { LaunchKitView } from './LaunchKitView';

interface SetupViewProps {
  account: ParentAccount;
  faceProfile: FaceProfile;
  settings: GlobalSettings;
  permissions: PermissionItem[];
  onOpenWizard: (step: 1 | 2 | 3) => void;
  onTogglePermission: (id: PermissionItem['id']) => void;
  onUpdateSettings: (patch: Partial<GlobalSettings>) => void;
  onResetDemoData: () => void;
  onNotify: (msg: string) => void;
}

export function SetupView({
  account,
  faceProfile,
  settings,
  permissions,
  onOpenWizard,
  onTogglePermission,
  onUpdateSettings,
  onResetDemoData,
  onNotify,
}: SetupViewProps) {
  const [showLaunchKit, setShowLaunchKit] = useState(false);

  if (showLaunchKit) {
    return <LaunchKitView onBack={() => setShowLaunchKit(false)} onNotify={onNotify} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-[#0F1F3D]">
          Setup &amp; Security
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your locally enrolled parent face profile, fallback Master PIN, OS permissions, and Google Play launch assets.
        </p>
      </div>

      {/* Google Play Launch Kit Banner */}
      <button
        type="button"
        onClick={() => setShowLaunchKit(true)}
        className="w-full bg-[#0F1F3D] text-white rounded-2xl p-5 flex items-center justify-between gap-4 text-left hover:bg-[#162B52] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-4 min-w-0">
          <img
            src={ASSETS.playstoreIcon}
            alt="FaceGuard Kids Play Store icon"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/15"
          />
          <div className="min-w-0">
            <p className="text-sm font-display font-bold flex items-center gap-1.5">
              <Rocket className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Google Play Launch Kit Ready</span>
            </p>
            <p className="text-xs text-slate-300 mt-0.5 truncate sm:whitespace-normal">
              Icon, feature graphic, store listing copy, Privacy Policy, Expo config, and Kotlin bridge.
            </p>
          </div>
        </div>
        <span className="min-h-[38px] px-3.5 rounded-xl bg-white text-[#0F1F3D] text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0">
          Open Kit
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </button>

      {/* Top Split: Face Profile + Local Privacy Card */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-stretch">
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
              {faceProfile.previewDataUrl ? (
                <img
                  src={faceProfile.previewDataUrl}
                  alt="Enrolled parent avatar"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  <ScanFace className="w-7 h-7" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-emerald-700">
                {faceProfile.enrolled ? 'Local Face Profile Enrolled' : 'Not Enrolled'}
              </p>
              <h2 className="text-lg font-display font-bold text-[#0F1F3D] mt-0.5 truncate">
                {faceProfile.displayName}
              </h2>
              <p className="text-xs text-slate-500 mt-1 truncate">
                {account.email} · {faceProfile.source === 'camera' ? 'Live webcam descriptor' : 'Sample test profile'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <KeyRound className="w-4 h-4 text-[#0F1F3D]" />
              <span>
                Master PIN:{' '}
                <span className="font-mono text-[#0F1F3D]">
                  {account.usingDefaultPin ? `${DEFAULT_PARENT_PIN} (default)` : 'Custom 6-digit hash'}
                </span>
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenWizard(1)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F1F3D] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Edit Account &amp; PIN
              </button>
              <button
                type="button"
                onClick={() => onOpenWizard(2)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0F1F3D] text-white text-xs font-semibold hover:bg-[#1A315E] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <ScanFace className="w-3.5 h-3.5" />
                Re-scan Face
              </button>
            </div>
          </div>
        </section>

        {/* Privacy Assurance Card with Generated Image */}
        <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col sm:flex-row lg:flex-row">
          <div className="sm:w-40 lg:w-44 h-40 sm:h-auto shrink-0 bg-slate-100">
            <img
              src={ASSETS.privacyShield}
              alt="Frosted glass shield representing local on-device biometric storage"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5 flex flex-col justify-center gap-2">
            <h3 className="text-sm font-display font-bold text-[#0F1F3D]">
              On-Device Privacy Only
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Facial descriptors, PIN hashes, and activity logs stay exclusively in local device storage. No photos or biometric templates are ever uploaded externally.
            </p>
          </div>
        </section>
      </div>

      {/* Security Preferences */}
      <section className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0F1F3D]">Require Blink Liveness Check</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Helps prevent spoofing with printed photos or another phone screen.
            </p>
          </div>
          <ToggleSwitch
            checked={settings.livenessBlinkRequired}
            onChange={(livenessBlinkRequired) => onUpdateSettings({ livenessBlinkRequired })}
            label="Toggle blink liveness check"
            activeColor="emerald"
          />
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0F1F3D]">Unauthorized Attempt Alerts</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Highlight failed face scans and wrong PIN entries at the top of the Activity Log.
            </p>
          </div>
          <ToggleSwitch
            checked={settings.soundAlertsEnabled}
            onChange={(soundAlertsEnabled) => onUpdateSettings({ soundAlertsEnabled })}
            label="Toggle attempt alerts"
          />
        </div>
      </section>

      {/* Permissions Checklist */}
      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-display font-bold text-[#0F1F3D]">
              Device Permissions Checklist
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Required permissions for OS-level app interception in a standalone mobile build.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenWizard(3)}
            className="text-xs font-semibold text-[#0F1F3D] hover:underline whitespace-nowrap cursor-pointer"
          >
            Open Wizard
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {permissions.map((perm) => (
            <div key={perm.id} className="px-5 py-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0F1F3D]">
                  {perm.title}
                  {!perm.required && (
                    <span className="text-xs font-normal text-slate-400"> · Optional</span>
                  )}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  {perm.description}
                </p>
                <p className="text-[11px] font-mono text-slate-400 mt-1">
                  {perm.platformNote}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onTogglePermission(perm.id)}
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
      </section>

      {/* Standalone Mobile Architecture Reference */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F1F3D]/5 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-[#0F1F3D]" />
            </div>
            <div>
              <h2 className="text-sm font-display font-bold text-[#0F1F3D]">
                Native Mobile Interception Notes
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Key modules used when shipping this experience as a standalone React Native / Expo app outside a sandbox.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onResetDemoData}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-[#0F1F3D] hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 p-3.5 space-y-1">
            <p className="font-mono font-medium text-[#0F1F3D]">expo-camera</p>
            <p className="text-slate-600 leading-relaxed">
              Live front-camera feed for enrollment and blink liveness frames without uploading images.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 space-y-1">
            <p className="font-mono font-medium text-[#0F1F3D]">expo-secure-store</p>
            <p className="text-slate-600 leading-relaxed">
              Hardware-backed storage for the salted Master PIN hash and local biometric template vectors.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 space-y-1">
            <p className="font-mono font-medium text-[#0F1F3D]">OS Lock Bridges</p>
            <p className="text-slate-600 leading-relaxed">
              Android <span className="font-mono">UsageStatsManager</span> + overlay service, or iOS Screen Time <span className="font-mono">FamilyControls</span> API.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            This web preview mirrors every Parent Dashboard flow, schedule engine, activity log, live webcam gate, and PIN fallback locally.
          </span>
        </div>
      </section>
    </div>
  );
}
