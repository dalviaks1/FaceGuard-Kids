import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BatteryFull,
  Lock,
  ScanFace,
  ShieldCheck,
  Unlock,
  Wifi,
} from 'lucide-react';
import { AppRule, GlobalSettings } from '../types';
import { ASSETS } from '../data/seed';
import { evaluateAppLock, formatDurationMs } from '../utils/security';
import { AppIconTile } from './AppIconTile';

interface ChildLauncherProps {
  apps: AppRule[];
  settings: GlobalSettings;
  nowMs: number;
  activeAppId: string | null;
  onTapApp: (app: AppRule) => void;
  onCloseActiveApp: () => void;
  onLockAndExit: (appId: string) => void;
}

export function ChildLauncher({
  apps,
  settings,
  nowMs,
  activeAppId,
  onTapApp,
  onCloseActiveApp,
  onLockAndExit,
}: ChildLauncherProps) {
  const [clockText, setClockText] = useState('');
  const [dateText, setDateText] = useState('');

  useEffect(() => {
    const d = new Date(nowMs);
    setClockText(d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    setDateText(d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }));
  }, [nowMs]);

  const activeApp = activeAppId ? apps.find((a) => a.id === activeAppId) : null;
  const activeEval = activeApp ? evaluateAppLock(activeApp, settings, nowMs) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#0F1F3D]">
            Child Mode Launcher
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tap any locked app below to experience how FaceGuard Kids intercepts launches with the full-screen Face-Scan Gate.
          </p>
        </div>
        <p className="text-xs text-slate-500 shrink-0">
          Device: {settings.childName} · {apps.filter((a) => a.locked).length} apps locked
        </p>
      </div>

      {/* Desktop Two-Column Split: Phone Simulator + Quick Legend */}
      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start">
        {/* Simulated Mobile Device Frame */}
        <div className="mx-auto w-full max-w-[380px] rounded-[42px] bg-[#0F1F3D] p-3 shadow-2xl shadow-[#0F1F3D]/20">
          <div className="relative rounded-[32px] overflow-hidden min-h-[660px] flex flex-col bg-[#0F1F3D]">
            {/* Wallpaper */}
            <img
              src={ASSETS.wallpaper}
              alt="Child device calming wallpaper"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0F1F3D]/35 via-transparent to-[#0F1F3D]/55" />

            {/* Status Bar */}
            <div className="relative z-10 px-6 pt-3.5 pb-2 flex items-center justify-between text-white text-xs font-medium">
              <span className="font-mono tabular-nums">{clockText || '9:41'}</span>
              <span className="w-20 h-5 rounded-full bg-black/75" aria-hidden="true" />
              <div className="flex items-center gap-1.5">
                <Wifi className="w-3.5 h-3.5" />
                <BatteryFull className="w-4 h-4" />
              </div>
            </div>

            {activeApp && activeEval ? (
              /* Simulated Open App Screen */
              <div className="relative z-10 flex-1 flex flex-col bg-white rounded-t-[26px] mt-2 overflow-hidden animate-fade-up">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={onCloseActiveApp}
                    className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Home
                  </button>
                  <span className="text-xs font-mono tabular-nums text-emerald-700 font-medium">
                    {activeEval.reason === 'grace_active'
                      ? `Grace ${formatDurationMs(activeEval.graceRemainingMs)}`
                      : 'Allowed App'}
                  </span>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
                  <AppIconTile iconKey={activeApp.iconKey} brandColor={activeApp.brandColor} size="xl" />
                  <div>
                    <h2 className="text-xl font-display font-bold text-[#0F1F3D]">
                      {activeApp.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 max-w-[240px] leading-relaxed">
                      {activeEval.reason === 'grace_active'
                        ? 'Temporarily unlocked by Parent verification. FaceGuard will re-lock automatically when the grace timer ends.'
                        : `${activeApp.name} is permitted under your current schedule and daily time limit.`}
                    </p>
                  </div>

                  {activeEval.reason === 'grace_active' && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3 w-full max-w-[230px]">
                      <p className="text-[11px] font-medium text-emerald-800">Time Remaining</p>
                      <p className="text-2xl font-mono font-semibold text-emerald-700 tabular-nums mt-0.5">
                        {formatDurationMs(activeEval.graceRemainingMs)}
                      </p>
                    </div>
                  )}

                  <div className="pt-4 w-full max-w-[230px] space-y-2">
                    {activeApp.locked && (
                      <button
                        type="button"
                        onClick={() => onLockAndExit(activeApp.id)}
                        className="w-full min-h-[44px] rounded-xl bg-[#0F1F3D] text-white text-sm font-semibold hover:bg-[#1A315E] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Lock className="w-4 h-4" />
                        Lock &amp; Exit App
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onCloseActiveApp}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      Return to Launcher
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Home Screen Grid */
              <div className="relative z-10 flex-1 flex flex-col justify-between px-5 pt-6 pb-6">
                <div className="text-center text-white mb-6">
                  <p className="text-xs font-medium text-white/80">{dateText}</p>
                  <p className="text-5xl font-display font-bold tracking-tight tabular-nums mt-1">
                    {clockText || '9:41'}
                  </p>
                </div>

                {/* App Icons Grid */}
                <div className="grid grid-cols-3 gap-x-4 gap-y-5 my-auto">
                  {apps.map((app) => {
                    const evaluation = evaluateAppLock(app, settings, nowMs);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => onTapApp(app)}
                        className="group flex flex-col items-center gap-1.5 cursor-pointer focus-visible:outline-white rounded-xl py-1"
                      >
                        <div className="relative transition-transform duration-150 group-active:scale-90">
                          <AppIconTile iconKey={app.iconKey} brandColor={app.brandColor} size="lg" />
                          {evaluation.isBlocked && (
                            <span
                              className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#0F1F3D] border-2 border-white flex items-center justify-center shadow-sm"
                              title={evaluation.label}
                            >
                              <Lock className="w-3 h-3 text-white" />
                            </span>
                          )}
                          {evaluation.reason === 'grace_active' && (
                            <span
                              className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-600 border-2 border-white flex items-center justify-center shadow-sm"
                              title="Temporarily unlocked"
                            >
                              <Unlock className="w-3 h-3 text-white" />
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-white text-center leading-tight drop-shadow-xs truncate w-full">
                          {app.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Quiet Home Indicator Bar */}
                <div className="pt-6 flex flex-col items-center gap-3">
                  <div className="w-full px-3.5 py-2.5 rounded-2xl bg-white/15 backdrop-blur-md text-white flex items-center justify-center gap-2 text-xs font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span className="truncate">FaceGuard Protection Active</span>
                  </div>
                  <span className="w-28 h-1 rounded-full bg-white/70" aria-hidden="true" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side Guide Column (Visible nicely on Desktop) */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <h2 className="text-base font-display font-bold text-[#0F1F3D]">
              How Interception Works
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              On a child&apos;s phone, locked apps show normally on the home screen. The moment an app is tapped, FaceGuard Kids immediately intercepts it with the full-screen Face-Scan Gate before any content appears.
            </p>
            <div className="divide-y divide-slate-100">
              <div className="py-3 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#0F1F3D]/5 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4 text-[#0F1F3D]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0F1F3D]">Locked Apps</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Require a live front-camera match with blink liveness before opening.
                  </p>
                </div>
              </div>
              <div className="py-3 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                  <Unlock className="w-4 h-4 text-emerald-700" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0F1F3D]">Grace Period Unlocks</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verified parent unlocks stay open for {settings.gracePeriodMinutes || 'manual'} {settings.gracePeriodMinutes ? 'minutes' : 'relock'} and then re-lock automatically.
                  </p>
                </div>
              </div>
              <div className="py-3 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FEF2F2] flex items-center justify-center shrink-0">
                  <ScanFace className="w-4 h-4 text-[#E14D43]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0F1F3D]">Unauthorized Attempt Logging</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Every unrecognized face or failed Master PIN entry is recorded immediately in the Activity Log.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-sm font-display font-bold text-[#0F1F3D] mb-3">
              Quick Test Locked Apps
            </h3>
            <div className="flex flex-wrap gap-2">
              {apps
                .filter((a) => evaluateAppLock(a, settings, nowMs).isBlocked)
                .slice(0, 5)
                .map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => onTapApp(app)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-[#0F1F3D] flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <AppIconTile iconKey={app.iconKey} brandColor={app.brandColor} size="sm" className="!w-5 !h-5 !rounded-[6px]" />
                    <span>{app.name}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
