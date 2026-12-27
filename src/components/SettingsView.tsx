import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Compass,
  KeyRound,
  Moon,
  Rocket,
  RotateCcw,
  ScanFace,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import {
  FaceProfile,
  GlobalSettings,
  ParentAccount,
  PlanState,
} from '../types';
import {
  AVAILABLE_COUNTRY,
  DEFAULT_PARENT_PIN,
  getTrialDaysLeft,
  LIFETIME_PRICE_DISPLAY,
} from '../data/seed';
import { ToggleSwitch } from './ToggleSwitch';
import { LaunchKitView } from './LaunchKitView';

interface SettingsViewProps {
  account: ParentAccount;
  faceProfile: FaceProfile;
  settings: GlobalSettings;
  plan: PlanState;
  nowMs: number;
  onOpenWizard: (step: 1 | 2 | 3) => void;
  onUpdateSettings: (patch: Partial<GlobalSettings>) => void;
  onOpenUpgrade: () => void;
  onRestorePurchase: () => void;
  onSetPlanStatus: (status: PlanState['status']) => void;
  onStartTour: () => void;
  onResetDemoData: () => void;
  onNotify: (msg: string) => void;
}

const FAQS = [
  {
    q: 'How does the free trial work?',
    a: `You get 7 days with everything unlocked. After that, you can keep 2 apps locked free forever—or pay ${LIFETIME_PRICE_DISPLAY} once to unlock unlimited apps with zero monthly fees. Available in ${AVAILABLE_COUNTRY}.`,
  },
  {
    q: 'Are my photos uploaded anywhere?',
    a: 'No. Your face profile and PIN stay strictly inside your phone. Nothing is sent to any server.',
  },
  {
    q: 'What if the camera does not recognize me?',
    a: `Tap "Fallback Parent PIN" at the bottom of the lock screen. The default test PIN is ${DEFAULT_PARENT_PIN} until you change it.`,
  },
  {
    q: 'How do I turn locks on or off?',
    a: 'Go to the Home tab and flip the switch beside any app. Tap the app name if you want to set a daily minute limit or allowed hours.',
  },
];

const UNLOCK_TIMES = [
  { mins: 5, label: '5 min' },
  { mins: 15, label: '15 min' },
  { mins: 30, label: '30 min' },
];

export function SettingsView({
  account,
  faceProfile,
  settings,
  plan,
  nowMs,
  onOpenWizard,
  onUpdateSettings,
  onOpenUpgrade,
  onRestorePurchase,
  onSetPlanStatus,
  onStartTour,
  onResetDemoData,
  onNotify,
}: SettingsViewProps) {
  const [showLaunchKit, setShowLaunchKit] = useState(false);
  const [openFaq, setOpenFaq] = useState<string>(FAQS[0].q);

  if (showLaunchKit) {
    return <LaunchKitView onBack={() => setShowLaunchKit(false)} onNotify={onNotify} />;
  }

  const daysLeft = getTrialDaysLeft(plan, nowMs);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-display font-bold text-[#0F1F3D]">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Your plan, face lock, bedtime hours, and quick help.
        </p>
      </div>

      {/* 1. Your Plan (Simple Trial + One-Time Unlock) */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-display font-bold text-[#0F1F3D]">
                {plan.status === 'lifetime'
                  ? 'Full Version Unlocked'
                  : plan.status === 'trial'
                  ? `7-Day Free Trial (${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left)`
                  : 'Free Plan (2 locked apps)'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {plan.status === 'lifetime'
                  ? 'Yours forever — no monthly or yearly charges.'
                  : `Try everything free, then pay ${LIFETIME_PRICE_DISPLAY} once to keep it forever (${AVAILABLE_COUNTRY}).`}
              </p>
            </div>
          </div>

          {plan.status !== 'lifetime' && (
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shrink-0"
            >
              Unlock Forever · {LIFETIME_PRICE_DISPLAY}
            </button>
          )}
        </div>

        {/* Simple Preview Switcher so owner can test all 3 plan states */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span>Preview plan:</span>
            <button
              type="button"
              onClick={() => onSetPlanStatus('trial')}
              className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                plan.status === 'trial'
                  ? 'bg-[#0F1F3D] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              7-day trial
            </button>
            <button
              type="button"
              onClick={() => onSetPlanStatus('expired_free')}
              className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                plan.status === 'expired_free'
                  ? 'bg-[#0F1F3D] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Trial ended
            </button>
            <button
              type="button"
              onClick={() => onSetPlanStatus('lifetime')}
              className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                plan.status === 'lifetime'
                  ? 'bg-[#0F1F3D] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Paid forever
            </button>
          </div>
          <button
            type="button"
            onClick={onRestorePurchase}
            className="text-[#0F1F3D] font-medium hover:underline cursor-pointer"
          >
            Restore purchase
          </button>
        </div>
      </section>

      {/* 2. Your Face & Parent PIN */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
        <div className="flex items-center gap-3.5">
          {faceProfile.previewDataUrl ? (
            <img
              src={faceProfile.previewDataUrl}
              alt="Parent face profile"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
              <ScanFace className="w-6 h-6 text-slate-400" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base font-display font-bold text-[#0F1F3D] truncate">
              Your Face &amp; Parent PIN
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {faceProfile.source === 'camera' ? 'Saved from your camera' : 'Using sample face'} · PIN{' '}
              <span className="font-mono text-[#0F1F3D]">
                {account.usingDefaultPin ? DEFAULT_PARENT_PIN : 'Custom'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onOpenWizard(2)}
            className="flex-1 min-w-[140px] min-h-[44px] px-4 rounded-xl bg-[#0F1F3D] text-white text-sm font-semibold hover:bg-[#1A315E] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <ScanFace className="w-4 h-4" />
            Scan My Face
          </button>
          <button
            type="button"
            onClick={() => onOpenWizard(1)}
            className="flex-1 min-w-[140px] min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white text-[#0F1F3D] text-sm font-medium hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            Change PIN
          </button>
        </div>
      </section>

      {/* 3. Simple Daily Routine (Bedtime & Unlock Timer) */}
      <section className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Moon className="w-5 h-5 text-[#0F1F3D] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#0F1F3D]">Night Bedtime Lock</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Keep locked apps closed automatically every night.
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.bedtimeEnabled}
              onChange={(bedtimeEnabled) => onUpdateSettings({ bedtimeEnabled })}
              label="Toggle bedtime lock"
            />
          </div>

          {settings.bedtimeEnabled && (
            <div className="grid grid-cols-2 gap-3 pl-8">
              <label className="block space-y-1">
                <span className="text-xs text-slate-500">Starts</span>
                <input
                  type="time"
                  value={settings.bedtimeStart}
                  onChange={(e) => onUpdateSettings({ bedtimeStart: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums text-[#0F1F3D]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-slate-500">Ends</span>
                <input
                  type="time"
                  value={settings.bedtimeEnd}
                  onChange={(e) => onUpdateSettings({ bedtimeEnd: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums text-[#0F1F3D]"
                />
              </label>
            </div>
          )}
        </div>

        <div className="p-5 space-y-3">
          <div className="flex items-start gap-3">
            <Timer className="w-5 h-5 text-[#0F1F3D] mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#0F1F3D]">Stay Open After Unlock</p>
              <p className="text-xs text-slate-500 mt-0.5">
                How long an app stays open after you unlock it with your face.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 pl-8">
            {UNLOCK_TIMES.map((opt) => (
              <button
                key={opt.mins}
                type="button"
                onClick={() => onUpdateSettings({ gracePeriodMinutes: opt.mins })}
                className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  settings.gracePeriodMinutes === opt.mins
                    ? 'bg-[#0F1F3D] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0F1F3D]">Ask for a Blink</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Stops someone from unlocking using a photo of your face.
            </p>
          </div>
          <ToggleSwitch
            checked={settings.livenessBlinkRequired}
            onChange={(livenessBlinkRequired) => onUpdateSettings({ livenessBlinkRequired })}
            label="Toggle blink check"
            activeColor="emerald"
          />
        </div>
      </section>

      {/* 4. Quick Help & Guided Tour */}
      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-display font-bold text-[#0F1F3D]">Help &amp; Quick Guide</h2>
            <p className="text-xs text-slate-500 mt-0.5">Simple answers if you ever get stuck.</p>
          </div>
          <button
            type="button"
            onClick={onStartTour}
            className="min-h-[40px] px-4 rounded-xl bg-[#0F1F3D] text-white text-xs font-semibold hover:bg-[#1A315E] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Compass className="w-4 h-4" />
            Take 20-Second Tour
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {FAQS.map((item) => {
            const expanded = openFaq === item.q;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? '' : item.q)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-medium text-[#0F1F3D]">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expanded && (
                  <p className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Owner Actions (Quietly tucked at the bottom) */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={() => setShowLaunchKit(true)}
          className="flex-1 bg-white rounded-2xl border border-slate-200/80 px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Rocket className="w-5 h-5 text-[#0F1F3D] shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F1F3D] truncate">Google Play Launch Kit</p>
              <p className="text-xs text-slate-500 truncate">Icon, listing, privacy policy &amp; Android build files</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onResetDemoData}
          className="min-h-[56px] px-5 rounded-2xl border border-slate-200/80 bg-white text-xs font-medium text-slate-600 hover:text-[#0F1F3D] hover:bg-slate-50 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          Reset App Data
        </button>
      </div>
    </div>
  );
}
