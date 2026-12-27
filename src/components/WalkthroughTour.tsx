import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass, X } from 'lucide-react';
import { NavTab } from '../types';

export interface TourStep {
  id: string;
  targetTab: NavTab;
  title: string;
  summary: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'home',
    targetTab: 'home',
    title: '1. Lock your apps here',
    summary:
      'Flip any switch ON to lock that app. Tap the app name if you want to set a daily time limit.',
  },
  {
    id: 'launcher',
    targetTab: 'launcher',
    title: '2. Try it like your child',
    summary:
      'Tap any app with a little lock icon to test the face-scan lock screen and PIN fallback (default PIN: 258046).',
  },
  {
    id: 'activity',
    targetTab: 'activity',
    title: '3. See what happened',
    summary:
      'Check whenever an app was unlocked or blocked. Tap Blocked to see only failed attempts.',
  },
  {
    id: 'settings',
    targetTab: 'settings',
    title: '4. Your plan, face & bedtime',
    summary:
      'Scan your own face, change your PIN, set bedtime hours, or unlock forever once (₹99, India only) after your 7-day free trial.',
  },
];

interface WalkthroughTourProps {
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onClose: () => void;
  onFinish: () => void;
}

export function WalkthroughTour({
  stepIndex,
  onStepChange,
  onClose,
  onFinish,
}: WalkthroughTourProps) {
  const step = TOUR_STEPS[stepIndex] || TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / TOUR_STEPS.length) * 100);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && !isLast) onStepChange(stepIndex + 1);
      if (e.key === 'ArrowLeft' && !isFirst) onStepChange(stepIndex - 1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isFirst, isLast, onClose, onStepChange, stepIndex]);

  return (
    <aside
      role="dialog"
      aria-label="Quick app guide"
      className="fixed bottom-[76px] lg:bottom-6 inset-x-3 lg:inset-x-auto lg:right-6 lg:w-[360px] z-40 bg-[#0F1F3D] text-white rounded-2xl shadow-2xl border border-white/10 overflow-hidden animate-fade-up"
    >
      <div className="h-1 bg-white/10 w-full">
        <div
          className="h-full bg-emerald-400 transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-emerald-300 flex items-center gap-1.5 font-medium tabular-nums">
            <Compass className="w-3.5 h-3.5" />
            Quick Tour · {stepIndex + 1} of {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tour"
            className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <h3 className="text-base font-display font-bold">{step.title}</h3>
          <p className="text-xs sm:text-sm text-slate-200 mt-1 leading-relaxed">
            {step.summary}
          </p>
        </div>

        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-2 text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            Close
          </button>
          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => onStepChange(stepIndex - 1)}
                className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                onClick={onFinish}
                className="min-h-[36px] px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Got it
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onStepChange(stepIndex + 1)}
                className="min-h-[36px] px-4 rounded-lg bg-white text-[#0F1F3D] hover:bg-slate-100 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
