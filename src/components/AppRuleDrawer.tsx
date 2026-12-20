import { useState } from 'react';
import { Clock, Lock, ShieldCheck, X } from 'lucide-react';
import { AppRule } from '../types';
import { AppIconTile } from './AppIconTile';
import { ToggleSwitch } from './ToggleSwitch';

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

interface AppRuleDrawerProps {
  app: AppRule;
  onClose: () => void;
  onSave: (updated: AppRule) => void;
  onTestGate: (app: AppRule) => void;
}

export function AppRuleDrawer({ app, onClose, onSave, onTestGate }: AppRuleDrawerProps) {
  const [draft, setDraft] = useState<AppRule>(app);

  const toggleDay = (dayIdx: number) => {
    const exists = draft.schedule.days.includes(dayIdx);
    const nextDays = exists
      ? draft.schedule.days.filter((d) => d !== dayIdx)
      : [...draft.schedule.days, dayIdx].sort();
    setDraft({
      ...draft,
      schedule: { ...draft.schedule, days: nextDays.length ? nextDays : [dayIdx] },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1F3D]/50 backdrop-blur-xs flex items-end lg:items-center lg:justify-end"
      onClick={onClose}
    >
      <div
        className="bg-white w-full lg:w-[440px] lg:h-full max-h-[90vh] lg:max-h-full rounded-t-3xl lg:rounded-none flex flex-col shadow-2xl animate-sheet-up lg:animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle on mobile */}
        <div className="lg:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <span className="w-10 h-1.5 rounded-full bg-slate-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <AppIconTile iconKey={draft.iconKey} brandColor={draft.brandColor} size="md" />
            <div className="min-w-0">
              <h2 className="text-base font-display font-bold text-[#0F1F3D] truncate">
                {draft.name}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {draft.category} · {draft.usedMinutesToday}m used today
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close app settings"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Face-Scan Lock Toggle */}
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <p className="text-sm font-semibold text-[#0F1F3D]">Require Face-Scan Lock</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Intercept this app with the live parent face gate before opening.
              </p>
            </div>
            <ToggleSwitch
              checked={draft.locked}
              onChange={(locked) => setDraft({ ...draft, locked })}
              label={`Toggle lock for ${draft.name}`}
            />
          </div>

          {/* Daily Time Cap */}
          <div className="space-y-3 pb-5 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0F1F3D]" />
                <span className="text-sm font-semibold text-[#0F1F3D]">Daily Time Limit</span>
              </div>
              <span className="text-sm font-mono font-medium tabular-nums text-[#0F1F3D]">
                {draft.dailyLimitMinutes === 0 ? 'Unlimited' : `${draft.dailyLimitMinutes} min / day`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={180}
              step={15}
              value={draft.dailyLimitMinutes}
              onChange={(e) => setDraft({ ...draft, dailyLimitMinutes: Number(e.target.value) })}
              className="w-full accent-[#0F1F3D] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
              <span>No cap</span>
              <span>30m</span>
              <span>60m</span>
              <span>120m</span>
              <span>180m</span>
            </div>
          </div>

          {/* Allowed Hours Schedule */}
          <div className="space-y-4 pb-5 border-b border-slate-100">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#0F1F3D]">Allowed Hours Schedule</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automatically trigger face lock outside this window.
                </p>
              </div>
              <ToggleSwitch
                checked={draft.schedule.enabled}
                onChange={(enabled) =>
                  setDraft({ ...draft, schedule: { ...draft.schedule, enabled } })
                }
                label={`Enable schedule for ${draft.name}`}
                activeColor="emerald"
              />
            </div>

            {draft.schedule.enabled && (
              <div className="space-y-4 pt-1">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">Allow From</span>
                    <input
                      type="time"
                      value={draft.schedule.startTime}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          schedule: { ...draft.schedule, startTime: e.target.value },
                        })
                      }
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums text-[#0F1F3D] focus:bg-white focus:border-[#0F1F3D] outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">Allow Until</span>
                    <input
                      type="time"
                      value={draft.schedule.endTime}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          schedule: { ...draft.schedule, endTime: e.target.value },
                        })
                      }
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums text-[#0F1F3D] focus:bg-white focus:border-[#0F1F3D] outline-none"
                    />
                  </label>
                </div>

                <div>
                  <span className="text-xs font-medium text-slate-600 block mb-2">Active Days</span>
                  <div className="grid grid-cols-7 gap-1.5">
                    {DAY_LABELS.map((letter, idx) => {
                      const active = draft.schedule.days.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleDay(idx)}
                          className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0F1F3D] text-white'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* PIN Fallback Option */}
          <div className="flex items-center justify-between gap-4 pb-2">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#0F1F3D] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#0F1F3D]">Allow Fallback Master PIN</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Show the 6-digit PIN button if a face scan fails.
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={draft.allowPinFallback}
              onChange={(allowPinFallback) => setDraft({ ...draft, allowPinFallback })}
              label={`Allow PIN fallback for ${draft.name}`}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onTestGate(draft);
            }}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm font-medium text-[#0F1F3D] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            Test Face-Scan Gate on {draft.name}
          </button>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center gap-3 shrink-0 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="flex-1 min-h-[44px] rounded-xl bg-[#0F1F3D] text-white text-sm font-semibold hover:bg-[#1A315E] transition-colors cursor-pointer"
          >
            Save Rule
          </button>
        </div>
      </div>
    </div>
  );
}
