import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Lock,
  ScanFace,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  SlidersHorizontal,
  Unlock,
} from 'lucide-react';
import { ActivityLogEntry, AppRule, FaceProfile, GlobalSettings } from '../types';
import { evaluateAppLock, formatDurationMs, formatTime12 } from '../utils/security';
import { AppIconTile } from './AppIconTile';
import { ToggleSwitch } from './ToggleSwitch';

interface DashboardViewProps {
  apps: AppRule[];
  logs: ActivityLogEntry[];
  settings: GlobalSettings;
  faceProfile: FaceProfile;
  nowMs: number;
  onToggleLock: (appId: string, nextLocked: boolean) => void;
  onRevokeGrace: (appId: string) => void;
  onSelectAppRule: (app: AppRule) => void;
  onLaunchGate: (app: AppRule) => void;
  onOpenLauncher: () => void;
  onOpenSetupWizard: () => void;
}

type FilterMode = 'all' | 'locked' | 'allowed' | 'grace';

export function DashboardView({
  apps,
  logs,
  settings,
  faceProfile,
  nowMs,
  onToggleLock,
  onRevokeGrace,
  onSelectAppRule,
  onLaunchGate,
  onOpenLauncher,
  onOpenSetupWizard,
}: DashboardViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');

  const stats = useMemo(() => {
    const lockedCount = apps.filter((a) => a.locked).length;
    const activeGrace = apps.filter((a) => a.graceUnlockedUntil && a.graceUnlockedUntil > nowMs).length;
    const totalUsedMins = apps.reduce((sum, a) => sum + a.usedMinutesToday, 0);
    const startOfDay = new Date(nowMs);
    startOfDay.setHours(0, 0, 0, 0);
    const blockedToday = logs.filter(
      (l) => (l.type === 'blocked_face' || l.type === 'blocked_pin') && l.timestamp >= startOfDay.getTime()
    ).length;
    return { lockedCount, activeGrace, totalUsedMins, blockedToday };
  }, [apps, logs, nowMs]);

  const filteredApps = useMemo(() => {
    return apps.filter((app) => {
      const q = search.trim().toLowerCase();
      if (q && !app.name.toLowerCase().includes(q) && !app.category.toLowerCase().includes(q)) {
        return false;
      }
      const evaluation = evaluateAppLock(app, settings, nowMs);
      if (filter === 'locked') return app.locked;
      if (filter === 'allowed') return !app.locked;
      if (filter === 'grace') return evaluation.reason === 'grace_active';
      return true;
    });
  }, [apps, search, filter, settings, nowMs]);

  const recentAlert = useMemo(
    () => logs.find((l) => l.type === 'blocked_face' || l.type === 'blocked_pin') || null,
    [logs]
  );

  const formattedScreenTime = `${Math.floor(stats.totalUsedMins / 60)}h ${stats.totalUsedMins % 60}m`;

  return (
    <div className="space-y-6">
      {/* Top Hero Banner Card */}
      <section className="bg-[#0F1F3D] text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <p className="text-xs font-medium text-slate-300">
            Protecting {settings.childName} · Local face profile {faceProfile.enrolled ? 'ready' : 'not enrolled'}
          </p>
          <h1 className="text-2xl sm:text-[28px] font-display font-bold tracking-tight text-balance">
            {stats.lockedCount} apps guarded by instant face scan
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Tap any restricted app inside the Child Launcher to test the live front-camera verification gate, blink liveness check, and fallback Master PIN.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenLauncher}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white text-[#0F1F3D] text-sm font-semibold hover:bg-slate-100 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            Open Child Launcher
          </button>
          <button
            type="button"
            onClick={onOpenSetupWizard}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <ScanFace className="w-4 h-4" />
            Face Setup
          </button>
        </div>
      </section>

      {/* 4-Column Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500">Locked Apps</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-2xl font-display font-bold text-[#0F1F3D] tabular-nums">
              {stats.lockedCount}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">of {apps.length}</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-[#0F1F3D]">
            <Lock className="w-3.5 h-3.5" />
            <span>Face-scan gate active</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500">Blocked Attempts</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-2xl font-display font-bold text-[#E14D43] tabular-nums">
              {stats.blockedToday}
            </span>
            <span className="text-xs text-slate-400">today</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-[#991B1B]">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span className="truncate">
              {recentAlert ? `Last: ${recentAlert.appName}` : 'No blocked attempts'}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500">Active Grace Unlocks</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-2xl font-display font-bold text-emerald-700 tabular-nums">
              {stats.activeGrace}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">
              {settings.gracePeriodMinutes === 0 ? 'manual' : `${settings.gracePeriodMinutes}m default`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-700">
            <Unlock className="w-3.5 h-3.5" />
            <span>{stats.activeGrace > 0 ? 'Re-locks automatically' : 'All locks enforced'}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500">Device Screen Time</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-2xl font-display font-bold text-[#0F1F3D] tabular-nums">
              {formattedScreenTime}
            </span>
            <span className="text-xs text-slate-400">today</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-600">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {settings.bedtimeEnabled
                ? `Bedtime ${formatTime12(settings.bedtimeStart)}`
                : 'Bedtime off'}
            </span>
          </div>
        </div>
      </section>

      {/* App Lock List Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-base font-display font-bold text-[#0F1F3D]">App Lock Controls</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Toggle protection per app or select any row to adjust daily caps and allowed hours.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search apps…"
                className="w-full sm:w-52 h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F1F3D] placeholder:text-slate-400 focus:bg-white focus:border-[#0F1F3D] outline-none"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'locked', label: 'Locked' },
                  { id: 'allowed', label: 'Open' },
                  { id: 'grace', label: 'Grace' },
                ] as { id: FilterMode; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    filter === tab.id
                      ? 'bg-white text-[#0F1F3D] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F1F3D]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Rows */}
        {filteredApps.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-[#0F1F3D]">No matching apps found</p>
            <p className="text-xs text-slate-500 mt-1">
              Try clearing your search or switching to the All tab.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredApps.map((app) => {
              const evaluation = evaluateAppLock(app, settings, nowMs);
              const limitPct =
                app.dailyLimitMinutes > 0
                  ? Math.min(100, Math.round((app.usedMinutesToday / app.dailyLimitMinutes) * 100))
                  : 0;
              const isAtLimit = app.dailyLimitMinutes > 0 && app.usedMinutesToday >= app.dailyLimitMinutes;

              return (
                <div
                  key={app.id}
                  onClick={() => onSelectAppRule(app)}
                  className="px-4 sm:px-5 py-3.5 flex items-center gap-3.5 hover:bg-slate-50/80 transition-colors cursor-pointer"
                >
                  <AppIconTile iconKey={app.iconKey} brandColor={app.brandColor} size="md" />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-semibold text-[#0F1F3D] truncate">
                        {app.name}
                      </span>
                      {evaluation.reason === 'grace_active' && (
                        <span className="text-xs font-mono font-medium text-emerald-700 tabular-nums whitespace-nowrap">
                          · Grace {formatDurationMs(evaluation.graceRemainingMs)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                      <span>{app.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          isAtLimit
                            ? 'text-[#991B1B] font-medium'
                            : evaluation.reason === 'grace_active'
                            ? 'text-emerald-700 font-medium'
                            : app.locked
                            ? 'text-[#0F1F3D] font-medium'
                            : 'text-emerald-700'
                        }
                      >
                        {evaluation.reason === 'grace_active'
                          ? 'Temporarily unlocked'
                          : isAtLimit
                          ? 'Daily limit reached'
                          : app.locked
                          ? 'Locked'
                          : 'Allowed'}
                      </span>
                      {app.schedule.enabled && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatTime12(app.schedule.startTime)}–{formatTime12(app.schedule.endTime)}
                          </span>
                        </>
                      )}
                    </div>

                    {app.dailyLimitMinutes > 0 && (
                      <div className="flex items-center gap-2.5 mt-2 max-w-xs">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isAtLimit
                                ? 'bg-[#E14D43]'
                                : limitPct >= 75
                                ? 'bg-amber-500'
                                : 'bg-emerald-600'
                            }`}
                            style={{ width: `${limitPct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {app.usedMinutesToday}m / {app.dailyLimitMinutes}m
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                    {evaluation.reason === 'grace_active' ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRevokeGrace(app.id);
                        }}
                        className="hidden sm:inline-flex min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FEF2F2] text-[#991B1B] text-xs font-semibold hover:bg-red-100 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Lock Now
                      </button>
                    ) : (
                      app.locked && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onLaunchGate(app);
                          }}
                          className="hidden sm:inline-flex min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-[#0F1F3D] text-xs font-medium hover:bg-slate-50 transition-colors items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <ScanFace className="w-3.5 h-3.5" />
                          Test Gate
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectAppRule(app);
                      }}
                      aria-label={`Configure ${app.name}`}
                      className="hidden md:flex min-w-[36px] min-h-[36px] items-center justify-center rounded-lg text-slate-400 hover:text-[#0F1F3D] hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                    </button>

                    <ToggleSwitch
                      checked={app.locked}
                      onChange={(next) => onToggleLock(app.id, next)}
                      label={`Lock ${app.name}`}
                    />

                    <ChevronRight className="w-4 h-4 text-slate-300 sm:hidden shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
