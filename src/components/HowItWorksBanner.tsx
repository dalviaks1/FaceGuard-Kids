import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  KeyRound,
  Lock,
  ScanFace,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { PlanState } from '../types';
import { ASSETS, getTrialDaysLeft, LIFETIME_PRICE_DISPLAY } from '../data/seed';

interface HowItWorksBannerProps {
  lockedCount: number;
  childName: string;
  plan: PlanState;
  nowMs: number;
  expanded: boolean;
  onToggleExpanded: () => void;
  onOpenLauncher: () => void;
  onOpenUpgrade: () => void;
}

export function HowItWorksBanner({
  lockedCount,
  childName,
  plan,
  nowMs,
  expanded,
  onToggleExpanded,
  onOpenLauncher,
  onOpenUpgrade,
}: HowItWorksBannerProps) {
  const daysLeft = getTrialDaysLeft(plan, nowMs);

  return (
    <section className="rounded-2xl overflow-hidden bg-[#0F1F3D] text-white shadow-lg shadow-[#0F1F3D]/10">
      {/* Top Hero Split: Friendly Message + Real Family Photograph */}
      <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] items-stretch">
        <div className="p-5 sm:p-6 flex flex-col justify-center gap-4">
          <div className="flex items-start gap-3.5">
            <img
              src={ASSETS.brandLogo}
              alt="FaceGuard Kids logo"
              referrerPolicy="no-referrer"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover shadow-md border border-white/15 shrink-0"
            />
            <div className="space-y-1">
              <p className="text-xs font-medium text-emerald-300">
                {plan.status === 'lifetime'
                  ? 'Full version unlocked forever'
                  : daysLeft > 0
                  ? `Free trial · ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left · India only`
                  : `Free plan · ${lockedCount} of ${plan.freeAppLimit} locks used`}
              </p>
              <h1 className="text-2xl sm:text-[26px] font-display font-bold tracking-tight leading-tight text-balance">
                {lockedCount === 0
                  ? 'Peace of mind when your child uses your phone'
                  : `${lockedCount} ${lockedCount === 1 ? 'app is' : 'apps are'} safely locked for ${childName}`}
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed max-w-md">
            Your child taps an app, and only your smiling face (or 6-digit PIN) can open it. Simple, private, and made for Indian families.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenLauncher}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white text-[#0F1F3D] text-sm font-semibold hover:bg-slate-100 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              Try Child Phone
            </button>

            {plan.status !== 'lifetime' && (
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 transition-colors whitespace-nowrap cursor-pointer"
              >
                Unlock · {LIFETIME_PRICE_DISPLAY} once
              </button>
            )}
          </div>
        </div>

        {/* Crisp, bright family photo on right */}
        <div className="relative h-56 md:h-auto min-h-[220px] bg-slate-800 overflow-hidden">
          <img
            src={ASSETS.familyPhoto}
            alt="Smiling Indian mother and son happily using a phone safely together"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
        </div>
      </div>

      {/* Bottom Infographic Strip */}
      <div className="bg-[#0B172E] px-5 sm:px-6 py-4 border-t border-white/10 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-200">
            How FaceGuard Kids works in 4 simple steps
          </span>
          <button
            type="button"
            onClick={onToggleExpanded}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:text-emerald-200 transition-colors cursor-pointer"
          >
            <span>{expanded ? 'Hide guide' : 'Show guide'}</span>
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {expanded && (
          <div className="space-y-3.5 animate-fade-up">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] gap-3 items-stretch">
              {/* Step 1 */}
              <div className="bg-white/8 border border-white/10 rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-emerald-300">STEP 1</span>
                  <Lock className="w-4 h-4 text-white/75" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-7 h-7 rounded-lg bg-red-600/90 flex items-center justify-center text-[10px] font-bold">YT</span>
                  <span className="w-7 h-7 rounded-lg bg-blue-600/90 flex items-center justify-center text-[10px] font-bold">GM</span>
                  <span className="w-7 h-7 rounded-lg bg-fuchsia-600/90 flex items-center justify-center text-[10px] font-bold">IG</span>
                  <span className="ml-auto text-[10px] font-mono text-emerald-300">ON</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Pick apps to lock</p>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                    Switch ON any app below.
                  </p>
                </div>
              </div>

              <div className="hidden lg:flex items-center justify-center text-white/35">
                <ArrowRight className="w-4 h-4" />
              </div>

              {/* Step 2 */}
              <div className="bg-white/8 border border-white/10 rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-emerald-300">STEP 2</span>
                  <ScanFace className="w-4 h-4 text-white/75" />
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-9 rounded-[999px] border-2 border-emerald-400 flex items-center justify-center bg-emerald-400/10 shrink-0">
                    <Eye className="w-4 h-4 text-emerald-300" />
                  </div>
                  <div className="text-[11px] leading-tight">
                    <p className="font-medium text-white">Blink check</p>
                    <p className="text-slate-300 text-[10px]">Blocks photos</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Face gate pops up</p>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                    Stops the app before opening.
                  </p>
                </div>
              </div>

              <div className="hidden lg:flex items-center justify-center text-white/35">
                <ArrowRight className="w-4 h-4" />
              </div>

              {/* Step 3 */}
              <div className="bg-white/8 border border-white/10 rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-emerald-300">STEP 3</span>
                  <ShieldCheck className="w-4 h-4 text-white/75" />
                </div>
                <div className="space-y-1 text-[11px]">
                  <div className="flex items-center gap-1.5 text-emerald-300 font-medium">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>You → Opens 15 min</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-red-300 font-medium">
                    <X className="w-3.5 h-3.5 shrink-0" />
                    <span>Other → Blocked</span>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Only you unlock</p>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                    Backup 6-digit PIN anytime.
                  </p>
                </div>
              </div>

              <div className="hidden lg:flex items-center justify-center text-white/35">
                <ArrowRight className="w-4 h-4" />
              </div>

              {/* Step 4 */}
              <div className="bg-emerald-500/15 border border-emerald-400/35 rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-emerald-300">STEP 4</span>
                  <KeyRound className="w-4 h-4 text-emerald-300" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-display font-bold text-white tabular-nums">
                    {LIFETIME_PRICE_DISPLAY}
                  </span>
                  <span className="text-[11px] text-emerald-200">once forever</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">7-day free trial</p>
                  <p className="text-[11px] text-emerald-100/90 mt-0.5 leading-snug">
                    No monthly fees · UPI ready.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Photos stay on your phone
              </span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>Zero ads</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>Test PIN: 258046</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>India only</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
