import { Check, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { PlanState } from '../types';
import { AVAILABLE_COUNTRY, getTrialDaysLeft, LIFETIME_PRICE_DISPLAY } from '../data/seed';

interface UpgradeModalProps {
  plan: PlanState;
  nowMs: number;
  reason?: string;
  onClose: () => void;
  onPurchase: () => void;
  onRestore: () => void;
}

const INCLUDED = [
  'Lock as many apps as you want',
  'Daily time limits & bedtime auto-lock',
  'Works 100% on your phone — no cloud needed',
  'Pay once in ₹ INR — zero monthly fees',
];

export function UpgradeModal({
  plan,
  nowMs,
  reason,
  onClose,
  onPurchase,
  onRestore,
}: UpgradeModalProps) {
  const daysLeft = getTrialDaysLeft(plan, nowMs);
  const isLifetime = plan.status === 'lifetime';

  return (
    <div
      className="fixed inset-0 z-[65] bg-[#0F1F3D]/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl animate-sheet-up sm:animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Navy Header */}
        <div className="bg-[#0F1F3D] text-white px-6 pt-5 pb-6 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade dialog"
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-300 hover:bg-white/10 hover:text-white flex items-center justify-center absolute right-4 top-4 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-11 h-11 rounded-xl bg-emerald-500/20 flex items-center justify-center mb-3">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>

          <h2 className="text-xl font-display font-bold leading-tight">
            {isLifetime ? 'Full Version Unlocked' : 'Try Free, Buy Once'}
          </h2>
          <p className="text-sm text-slate-300 mt-1 leading-relaxed">
            {isLifetime
              ? 'Thank you for supporting FaceGuard Kids. All features are yours permanently.'
              : reason ||
                (daysLeft > 0
                  ? `You have ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left in your free trial. Pay once to keep it forever.`
                  : 'Your 7-day trial ended. Keep up to 2 locked apps free, or unlock everything once.')}
          </p>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {!isLifetime && (
            <div className="pb-4 border-b border-slate-100 space-y-1">
              <div className="flex items-baseline gap-2.5">
                <span className="text-4xl font-display font-bold text-[#0F1F3D] tabular-nums">
                  {LIFETIME_PRICE_DISPLAY}
                </span>
                <span className="text-sm text-slate-500">
                  one-time · yours forever
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Available in {AVAILABLE_COUNTRY} · Google Play UPI, Cards &amp; NetBanking supported
              </p>
            </div>
          )}

          {/* Simple Checklist */}
          <ul className="space-y-2.5">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* Action Buttons */}
          {isLifetime ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] rounded-xl bg-[#0F1F3D] text-white text-sm font-semibold hover:bg-[#1A315E] transition-colors cursor-pointer"
            >
              Done
            </button>
          ) : (
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onPurchase}
                className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Unlock Forever · {LIFETIME_PRICE_DISPLAY}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {daysLeft > 0 ? `Keep Using Free Trial (${daysLeft}d left)` : 'Stay on Free (2 Locked Apps)'}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={onRestore}
                  className="inline-flex items-center gap-1.5 hover:text-[#0F1F3D] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Restore purchase
                </button>
                <span className="text-[11px] text-slate-400">Preview checkout</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
