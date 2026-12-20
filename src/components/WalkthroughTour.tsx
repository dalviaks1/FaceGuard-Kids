import { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  ScanFace,
  X,
} from 'lucide-react';
import { NavTab } from '../types';

export interface TourStep {
  id: string;
  targetTab: NavTab;
  title: string;
  summary: string;
  tip: string;
  actionLabel?: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'dashboard',
    targetTab: 'dashboard',
    title: 'Manage App Locks',
    summary:
      'Use the toggle switches on the right to lock or open any app instantly. Tap a row to edit its daily time limit or allowed hours.',
    tip: 'Use the All, Locked, Open, and Grace filter tabs to find apps fast.',
  },
  {
    id: 'schedules',
    targetTab: 'schedules',
    title: 'Set Schedules & Grace Periods',
    summary:
      'Control how long apps stay unlocked after your face is verified, turn on overnight bedtime lock, and check every app on the 24-hour timeline.',
    tip: 'Emerald bars show hours when an app opens freely without a scan.',
  },
  {
    id: 'launcher',
    targetTab: 'launcher',
    title: 'Try the Child Launcher',
    summary:
      'This simulated home screen shows what your child sees. Locked apps carry a small lock icon in the corner.',
    tip: 'Tap YouTube, TikTok, or any locked icon to trigger interception live.',
  },
  {
    id: 'gate',
    targetTab: 'launcher',
    title: 'Face-Scan Gate & PIN Fallback',
    summary:
      'The full-screen gate opens your front camera with a blink liveness check. Unrecognized faces stay blocked and are logged immediately.',
    tip: 'If no webcam is attached, use the test controls or the 6-digit PIN (default 258046).',
    actionLabel: 'Preview Face-Scan Gate',
  },
  {
    id: 'activity',
    targetTab: 'activity',
    title: 'Review Activity & Alerts',
    summary:
      'Track every unlocked session, rule update, and unauthorized face or wrong-PIN alert with exact timestamps.',
    tip: 'Filter by Blocked to focus on security alerts, or click Export CSV.',
  },
  {
    id: 'setup',
    targetTab: 'setup',
    title: 'Biometrics, Privacy & Launch Kit',
    summary:
      'Enroll your real webcam face, update your Master PIN, check OS permissions, or open the Google Play Launch Kit anytime.',
    tip: 'All face profiles and PIN hashes stay strictly on this device.',
    actionLabel: 'Open Setup Wizard',
  },
];

interface WalkthroughTourProps {
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onClose: () => void;
  onFinish: () => void;
  onTriggerAction: (stepId: string) => void;
}

export function WalkthroughTour({
  stepIndex,
  onStepChange,
  onClose,
  onFinish,
  onTriggerAction,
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
      aria-label="Guided app walkthrough"
      className="fixed bottom-[76px] lg:bottom-6 inset-x-3 lg:inset-x-auto lg:right-6 lg:w-[390px] z-40 bg-[#0F1F3D] text-white rounded-2xl shadow-2xl shadow-[#0F1F3D]/35 border border-white/10 overflow-hidden animate-fade-up"
    >
      {/* Top Progress Hairline */}
      <div className="h-1 bg-white/10 w-full">
        <div
          className="h-full bg-emerald-400 transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-4 sm:p-5 space-y-3.5">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-xs font-mono text-slate-300 tabular-nums">
              Guided Tour · Step {stepIndex + 1} of {TOUR_STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guided tour"
            className="min-w-[32px] min-h-[32px] -mr-1.5 -mt-1.5 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-1.5">
          <h3 className="text-base font-display font-bold text-white">
            {step.title}
          </h3>
          <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
            {step.summary}
          </p>
          <p className="text-xs text-emerald-300/95 leading-relaxed pt-0.5">
            Tip: {step.tip}
          </p>
        </div>

        {/* Optional contextual try-it button */}
        {step.actionLabel && (
          <button
            type="button"
            onClick={() => onTriggerAction(step.id)}
            className="w-full min-h-[38px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <ScanFace className="w-3.5 h-3.5 text-emerald-300" />
            {step.actionLabel}
          </button>
        )}

        {/* Controls */}
        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-2.5 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => onStepChange(stepIndex - 1)}
                className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={onFinish}
                className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                Finish
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onStepChange(stepIndex + 1)}
                className="min-h-[38px] px-4 rounded-xl bg-white text-[#0F1F3D] hover:bg-slate-100 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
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
