import { Clock, Moon, ShieldCheck, Timer } from 'lucide-react';
import { AppRule, GlobalSettings } from '../types';
import { formatTime12 } from '../utils/security';
import { AppIconTile } from './AppIconTile';
import { ToggleSwitch } from './ToggleSwitch';

const DAY_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const GRACE_OPTIONS = [
  { minutes: 5, label: '5 min' },
  { minutes: 15, label: '15 min' },
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '60 min' },
  { minutes: 0, label: 'Until locked' },
];

interface SchedulesViewProps {
  apps: AppRule[];
  settings: GlobalSettings;
  onUpdateSettings: (patch: Partial<GlobalSettings>) => void;
  onSelectAppRule: (app: AppRule) => void;
  onToggleSchedule: (appId: string, enabled: boolean) => void;
}

function getTimelinePercent(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return ((h * 60 + m) / 1440) * 100;
}

export function SchedulesView({
  apps,
  settings,
  onUpdateSettings,
  onSelectAppRule,
  onToggleSchedule,
}: SchedulesViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-[#0F1F3D]">
          Schedules &amp; Time Limits
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure allowed hours, daily screen-time caps, and how long apps stay unlocked after a verified parent face scan.
        </p>
      </div>

      {/* Global Controls Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Grace Period Selector */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h2 className="text-sm font-display font-bold text-[#0F1F3D]">
                Parent Unlock Grace Period
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                After your face is verified, keep the target app unlocked for this duration before re-engaging the face gate.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {GRACE_OPTIONS.map((opt) => {
              const active = settings.gracePeriodMinutes === opt.minutes;
              return (
                <button
                  key={opt.minutes}
                  type="button"
                  onClick={() => onUpdateSettings({ gracePeriodMinutes: opt.minutes })}
                  className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F1F3D] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Global Bedtime Lock */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0F1F3D]/5 flex items-center justify-center shrink-0">
                <Moon className="w-5 h-5 text-[#0F1F3D]" />
              </div>
              <div>
                <h2 className="text-sm font-display font-bold text-[#0F1F3D]">
                  Overnight Bedtime Lock
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Automatically locks all restricted apps overnight regardless of remaining daily minutes.
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.bedtimeEnabled}
              onChange={(bedtimeEnabled) => onUpdateSettings({ bedtimeEnabled })}
              label="Toggle bedtime lock"
            />
          </div>

          <div className={`grid grid-cols-2 gap-3 ${settings.bedtimeEnabled ? '' : 'opacity-50 pointer-events-none'}`}>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">Lock Starts</span>
              <input
                type="time"
                value={settings.bedtimeStart}
                onChange={(e) => onUpdateSettings({ bedtimeStart: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums text-[#0F1F3D] focus:bg-white focus:border-[#0F1F3D] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">Lock Ends</span>
              <input
                type="time"
                value={settings.bedtimeEnd}
                onChange={(e) => onUpdateSettings({ bedtimeEnd: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums text-[#0F1F3D] focus:bg-white focus:border-[#0F1F3D] outline-none"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Per-App 24-Hour Schedule Timeline */}
      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-display font-bold text-[#0F1F3D]">App Allowed Windows</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Emerald bars show daily hours when apps open freely. Click any row to edit times or caps.
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
              Allowed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-200" />
              Face-Scan Lock
            </span>
          </div>
        </div>

        {/* Hour Axis */}
        <div className="hidden md:grid grid-cols-[200px_1fr_110px] gap-4 px-5 py-2 bg-slate-50/70 border-b border-slate-100 text-[11px] font-mono text-slate-400 tabular-nums">
          <span>App</span>
          <div className="flex justify-between">
            <span>12a</span>
            <span>6a</span>
            <span>12p</span>
            <span>6p</span>
            <span>12a</span>
          </div>
          <span className="text-right">Daily Cap</span>
        </div>

        <div className="divide-y divide-slate-100">
          {apps.map((app) => {
            const startPct = getTimelinePercent(app.schedule.startTime);
            const endPct = getTimelinePercent(app.schedule.endTime);
            const widthPct = Math.max(2, endPct - startPct);

            return (
              <div
                key={app.id}
                onClick={() => onSelectAppRule(app)}
                className="px-5 py-4 grid grid-cols-1 md:grid-cols-[200px_1fr_110px] gap-3 md:gap-4 items-center hover:bg-slate-50/80 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between md:justify-start gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AppIconTile iconKey={app.iconKey} brandColor={app.brandColor} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F1F3D] truncate">{app.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {app.schedule.enabled
                          ? `${formatTime12(app.schedule.startTime)} – ${formatTime12(app.schedule.endTime)}`
                          : 'No schedule set'}
                      </p>
                    </div>
                  </div>
                  <div className="md:hidden">
                    <ToggleSwitch
                      checked={app.schedule.enabled}
                      onChange={(enabled) => onToggleSchedule(app.id, enabled)}
                      label={`Schedule for ${app.name}`}
                      activeColor="emerald"
                    />
                  </div>
                </div>

                {/* 24h visual bar */}
                <div className="space-y-1.5">
                  <div className="h-3 rounded-full bg-slate-100 relative overflow-hidden">
                    {app.schedule.enabled ? (
                      <div
                        className="absolute top-0 bottom-0 bg-emerald-500 rounded-full"
                        style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                      />
                    ) : !app.locked ? (
                      <div className="absolute inset-0 bg-emerald-200/80 rounded-full" />
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      {app.schedule.enabled ? (
                        app.schedule.days.map((d) => DAY_SHORT[d]).join(' · ')
                      ) : !app.locked ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <ShieldCheck className="w-3 h-3" /> Open all day
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Clock className="w-3 h-3" /> Locked until face scan
                        </span>
                      )}
                    </span>
                    <span className="md:hidden font-mono tabular-nums">
                      {app.dailyLimitMinutes > 0 ? `${app.dailyLimitMinutes}m cap` : 'No cap'}
                    </span>
                  </div>
                </div>

                {/* Desktop right column */}
                <div className="hidden md:flex items-center justify-end gap-2">
                  <span className="text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {app.dailyLimitMinutes > 0 ? `${app.dailyLimitMinutes}m / day` : 'Unlimited'}
                  </span>
                  <ToggleSwitch
                    checked={app.schedule.enabled}
                    onChange={(enabled) => onToggleSchedule(app.id, enabled)}
                    label={`Toggle schedule for ${app.name}`}
                    activeColor="emerald"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
