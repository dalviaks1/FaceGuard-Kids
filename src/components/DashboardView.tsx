import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Lock, Search, Unlock } from 'lucide-react';
import { AppRule, GlobalSettings, PlanState } from '../types';
import { evaluateAppLock, formatDurationMs, formatTime12 } from '../utils/security';
import { AppIconTile } from './AppIconTile';
import { ToggleSwitch } from './ToggleSwitch';
import { HowItWorksBanner } from './HowItWorksBanner';

interface DashboardViewProps {
  apps: AppRule[];
  settings: GlobalSettings;
  plan: PlanState;
  nowMs: number;
  onToggleLock: (appId: string, nextLocked: boolean) => void;
  onRevokeGrace: (appId: string) => void;
  onSelectAppRule: (app: AppRule) => void;
  onOpenLauncher: () => void;
  onOpenUpgrade: (reason?: string) => void;
}

type FilterMode = 'all' | 'locked' | 'open';

const GUIDE_OPEN_KEY = 'faceguard_infographic_open_v1';

export function DashboardView({
  apps,
  settings,
  plan,
  nowMs,
  onToggleLock,
  onRevokeGrace,
  onSelectAppRule,
  onOpenLauncher,
  onOpenUpgrade,
}: DashboardViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [showGuide, setShowGuide] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(GUIDE_OPEN_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(GUIDE_OPEN_KEY, String(showGuide));
    } catch {
      // Ignore storage errors
    }
  }, [showGuide]);

  const lockedCount = useMemo(() => apps.filter((a) => a.locked).length, [apps]);
  const isExpiredFree = plan.status === 'expired_free';

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((app) => {
      if (q && !app.name.toLowerCase().includes(q)) return false;
      if (filter === 'locked') return app.locked;
      if (filter === 'open') return !app.locked;
      return true;
    });
  }, [apps, search, filter]);

  return (
    <div className="space-y-5">
      {/* Attractive Logo + Visual How It Works Infographic Banner */}
      <HowItWorksBanner
        lockedCount={lockedCount}
        childName={settings.childName}
        plan={plan}
        nowMs={nowMs}
        expanded={showGuide}
        onToggleExpanded={() => setShowGuide((prev) => !prev)}
        onOpenLauncher={onOpenLauncher}
        onOpenUpgrade={() => onOpenUpgrade()}
      />

      {/* Simple App Lock List */}
      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-display font-bold text-[#0F1F3D]">Apps on This Phone</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isExpiredFree
                ? `Free plan locks up to ${plan.freeAppLimit} apps. Upgrade once for unlimited.`
                : 'Tap any row to change its daily time limit or allowed hours.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Find an app…"
                className="w-full sm:w-44 h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F1F3D] placeholder:text-slate-400 focus:bg-white focus:border-[#0F1F3D] outline-none"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'locked', label: 'Locked' },
                  { id: 'open', label: 'Open' },
                ] as { id: FilterMode; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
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

        {filteredApps.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-semibold text-[#0F1F3D]">No apps match</p>
            <p className="text-xs text-slate-500 mt-1">Try clearing your search box.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredApps.map((app) => {
              const evaluation = evaluateAppLock(app, settings, nowMs);
              const isGrace = evaluation.reason === 'grace_active';
              const isAtLimit = app.dailyLimitMinutes > 0 && app.usedMinutesToday >= app.dailyLimitMinutes;

              return (
                <div
                  key={app.id}
                  onClick={() => onSelectAppRule(app)}
                  className="px-4 sm:px-5 py-3.5 flex items-center gap-3.5 hover:bg-slate-50/80 transition-colors cursor-pointer"
                >
                  <AppIconTile iconKey={app.iconKey} brandColor={app.brandColor} size="md" />

                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold text-[#0F1F3D] truncate">
                      {app.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                      {isGrace ? (
                        <span className="text-emerald-700 font-medium inline-flex items-center gap-1 tabular-nums">
                          <Unlock className="w-3 h-3" />
                          Open for {formatDurationMs(evaluation.graceRemainingMs)}
                        </span>
                      ) : app.locked ? (
                        <span className="text-[#0F1F3D] font-medium inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          Locked
                        </span>
                      ) : (
                        <span className="text-emerald-700">Open</span>
                      )}

                      {app.dailyLimitMinutes > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className={isAtLimit ? 'text-[#991B1B] font-medium tabular-nums' : 'tabular-nums'}>
                            {isAtLimit
                              ? 'Time used up'
                              : `${app.usedMinutesToday} of ${app.dailyLimitMinutes} min`}
                          </span>
                        </>
                      )}

                      {app.schedule.enabled && (
                        <>
                          <span aria-hidden="true" className="hidden sm:inline">·</span>
                          <span className="hidden sm:inline tabular-nums">
                            {formatTime12(app.schedule.startTime)}–{formatTime12(app.schedule.endTime)}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                    {isGrace && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRevokeGrace(app.id);
                        }}
                        className="min-h-[36px] px-3 rounded-lg bg-[#FEF2F2] text-[#991B1B] text-xs font-semibold hover:bg-red-100 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Lock now
                      </button>
                    )}

                    <ToggleSwitch
                      checked={app.locked}
                      onChange={(next) => onToggleLock(app.id, next)}
                      label={app.locked ? `Unlock ${app.name}` : `Lock ${app.name}`}
                    />
                    <ChevronRight className="w-4 h-4 text-slate-300 hidden sm:block" />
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
