import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CalendarClock,
  Compass,
  HelpCircle,
  LayoutDashboard,
  ScanFace,
  Settings2,
  Shield,
  Smartphone,
} from 'lucide-react';
import {
  ActivityLogEntry,
  AppRule,
  FaceGuardState,
  GlobalSettings,
  NavTab,
  PermissionItem,
} from './types';
import { DEFAULT_PARENT_PIN, INITIAL_STATE, STORAGE_KEY } from './data/seed';
import { evaluateAppLock, hashSecret } from './utils/security';
import { DashboardView } from './components/DashboardView';
import { SchedulesView } from './components/SchedulesView';
import { ChildLauncher } from './components/ChildLauncher';
import { ActivityLogView } from './components/ActivityLogView';
import { SetupView } from './components/SetupView';
import { HelpView } from './components/HelpView';
import { TOUR_STEPS, WalkthroughTour } from './components/WalkthroughTour';
import { AppRuleDrawer } from './components/AppRuleDrawer';
import { FaceScanGate } from './components/FaceScanGate';
import { OnboardingWizard } from './components/OnboardingWizard';

const TOUR_STORAGE_KEY = 'faceguard_tour_completed_v1';

function loadInitialState(): FaceGuardState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as FaceGuardState;
    if (!parsed.apps || !parsed.settings || !parsed.account) return INITIAL_STATE;
    return parsed;
  } catch {
    return INITIAL_STATE;
  }
}

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Apps', icon: LayoutDashboard },
  { id: 'schedules', label: 'Schedules', shortLabel: 'Limits', icon: CalendarClock },
  { id: 'launcher', label: 'Child Launcher', shortLabel: 'Child', icon: Smartphone },
  { id: 'activity', label: 'Activity Log', shortLabel: 'Log', icon: Activity },
  { id: 'setup', label: 'Setup & Security', shortLabel: 'Setup', icon: Settings2 },
];

export default function App() {
  const [state, setState] = useState<FaceGuardState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Modals / Overlays
  const [selectedRuleAppId, setSelectedRuleAppId] = useState<string | null>(null);
  const [gateAppId, setGateAppId] = useState<string | null>(null);
  const [gateReason, setGateReason] = useState<string>('Locked by Parent');
  const [activeChildAppId, setActiveChildAppId] = useState<string | null>(null);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | null>(null);
  const [tourIndex, setTourIndex] = useState<number | null>(null);
  const [tourCompleted, setTourCompleted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(TOUR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  const startTour = useCallback((index = 0) => {
    const safeIdx = Math.max(0, Math.min(index, TOUR_STEPS.length - 1));
    setTourIndex(safeIdx);
    setActiveTab(TOUR_STEPS[safeIdx].targetTab);
  }, []);

  const changeTourStep = useCallback((index: number) => {
    const safeIdx = Math.max(0, Math.min(index, TOUR_STEPS.length - 1));
    setTourIndex(safeIdx);
    setActiveTab(TOUR_STEPS[safeIdx].targetTab);
  }, []);

  const finishTour = useCallback(() => {
    setTourIndex(null);
    setTourCompleted(true);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    showToast('Guided tour completed');
  }, [showToast]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Ensure default PIN hash is initialized via Web Crypto
  useEffect(() => {
    if (state.account.pinHash) return;
    let active = true;
    hashSecret(DEFAULT_PARENT_PIN, state.account.salt).then((pinHash) => {
      if (!active) return;
      setState((prev) => ({
        ...prev,
        account: { ...prev.account, pinHash },
      }));
    });
    return () => {
      active = false;
    };
  }, [state.account.pinHash, state.account.salt]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // 1-second clock ticker for grace period countdowns & automatic re-locking
  useEffect(() => {
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setState((prev) => {
        const hasExpired = prev.apps.some(
          (a) => a.graceUnlockedUntil !== null && a.graceUnlockedUntil <= current
        );
        if (!hasExpired) return prev;
        return {
          ...prev,
          apps: prev.apps.map((a) =>
            a.graceUnlockedUntil !== null && a.graceUnlockedUntil <= current
              ? { ...a, graceUnlockedUntil: null }
              : a
          ),
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const appendLog = useCallback((entry: Omit<ActivityLogEntry, 'id' | 'timestamp'>) => {
    setState((prev) => ({
      ...prev,
      logs: [
        {
          ...entry,
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
        },
        ...prev.logs,
      ].slice(0, 150),
    }));
  }, []);

  const handleToggleLock = (appId: string, nextLocked: boolean) => {
    const app = state.apps.find((a) => a.id === appId);
    if (!app) return;
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.id === appId
          ? { ...a, locked: nextLocked, graceUnlockedUntil: nextLocked ? a.graceUnlockedUntil : null }
          : a
      ),
    }));
    appendLog({
      appId,
      appName: app.name,
      type: 'rule_changed',
      actor: 'Parent',
      summary: nextLocked ? `Locked ${app.name}` : `Unlocked ${app.name}`,
      detail: nextLocked ? 'Face-scan gate enabled' : 'Open access permitted',
    });
    showToast(nextLocked ? `${app.name} is now locked` : `${app.name} is now open`);
  };

  const handleToggleSchedule = (appId: string, enabled: boolean) => {
    const app = state.apps.find((a) => a.id === appId);
    if (!app) return;
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.id === appId ? { ...a, schedule: { ...a.schedule, enabled } } : a
      ),
    }));
    showToast(enabled ? `Schedule enabled for ${app.name}` : `Schedule paused for ${app.name}`);
  };

  const handleSaveRule = (updated: AppRule) => {
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) => (a.id === updated.id ? updated : a)),
    }));
    appendLog({
      appId: updated.id,
      appName: updated.name,
      type: 'rule_changed',
      actor: 'Parent',
      summary: `Updated ${updated.name} rules`,
      detail: `${updated.dailyLimitMinutes > 0 ? `${updated.dailyLimitMinutes}m daily cap` : 'No daily cap'}${
        updated.schedule.enabled
          ? ` · Allowed ${updated.schedule.startTime}–${updated.schedule.endTime}`
          : ''
      }`,
    });
    setSelectedRuleAppId(null);
    showToast(`Saved rules for ${updated.name}`);
  };

  const handleRevokeGrace = (appId: string) => {
    const app = state.apps.find((a) => a.id === appId);
    if (!app) return;
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) => (a.id === appId ? { ...a, graceUnlockedUntil: null } : a)),
    }));
    if (activeChildAppId === appId) setActiveChildAppId(null);
    showToast(`${app.name} re-locked immediately`);
  };

  const handleUpdateSettings = (patch: Partial<GlobalSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    showToast('Settings updated');
  };

  const handleTogglePermission = (id: PermissionItem['id']) => {
    setState((prev) => ({
      ...prev,
      permissions: prev.permissions.map((p) => (p.id === id ? { ...p, granted: !p.granted } : p)),
    }));
  };

  const handleTapChildApp = (app: AppRule) => {
    const evaluation = evaluateAppLock(app, state.settings, Date.now());
    if (evaluation.isBlocked) {
      setGateReason(evaluation.label);
      setGateAppId(app.id);
    } else {
      setActiveChildAppId(app.id);
      appendLog({
        appId: app.id,
        appName: app.name,
        type: 'app_opened',
        actor: 'Child',
        summary: `Opened ${app.name}`,
        detail: evaluation.reason === 'grace_active' ? 'Opened during parent grace period' : evaluation.label,
      });
    }
  };

  const handleLaunchGateDirect = (app: AppRule) => {
    const evaluation = evaluateAppLock(app, state.settings, Date.now());
    setGateReason(evaluation.isBlocked ? evaluation.label : 'Manual parent gate test');
    setGateAppId(app.id);
  };

  const handleGateVerified = (method: 'face' | 'pin') => {
    const app = state.apps.find((a) => a.id === gateAppId);
    if (!app) return;
    const graceMins = state.settings.gracePeriodMinutes;
    const unlockUntil = graceMins > 0 ? Date.now() + graceMins * 60 * 1000 : Date.now() + 24 * 60 * 60 * 1000;

    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.id === app.id ? { ...a, graceUnlockedUntil: unlockUntil } : a
      ),
    }));

    appendLog({
      appId: app.id,
      appName: app.name,
      type: method === 'face' ? 'unlocked_face' : 'unlocked_pin',
      actor: 'Parent',
      summary: `Unlocked ${app.name} via ${method === 'face' ? 'Face Scan' : 'Master PIN'}`,
      detail:
        graceMins > 0
          ? `${graceMins}-minute grace period granted`
          : 'Unlocked until manually re-locked',
    });

    setGateAppId(null);
    setActiveTab('launcher');
    setActiveChildAppId(app.id);
    showToast(`${app.name} unlocked via ${method === 'face' ? 'Face Scan' : 'PIN'}`);
  };

  const handleGateBlocked = (method: 'face' | 'pin', detail: string) => {
    const app = state.apps.find((a) => a.id === gateAppId);
    if (!app) return;
    appendLog({
      appId: app.id,
      appName: app.name,
      type: method === 'face' ? 'blocked_face' : 'blocked_pin',
      actor: 'Child',
      summary:
        method === 'face'
          ? `Unrecognized face blocked on ${app.name}`
          : `Incorrect Master PIN attempt on ${app.name}`,
      detail,
    });
  };

  const selectedRuleApp = selectedRuleAppId
    ? state.apps.find((a) => a.id === selectedRuleAppId) || null
    : null;
  const gateApp = gateAppId ? state.apps.find((a) => a.id === gateAppId) || null : null;

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#0F1F3D] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[252px] lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200/80 z-30">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0F1F3D] text-white flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <span className="text-[17px] font-display font-bold tracking-tight text-[#0F1F3D] whitespace-nowrap">
            FaceGuard Kids
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const isTourTarget = tourIndex !== null && TOUR_STEPS[tourIndex]?.targetTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0F1F3D] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F1F3D]'
                } ${isTourTarget ? 'ring-2 ring-emerald-500 ring-offset-2' : ''}`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-100 space-y-1">
            <button
              type="button"
              onClick={() => setActiveTab('help')}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'help'
                  ? 'bg-[#0F1F3D] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F1F3D]'
              }`}
            >
              <HelpCircle className="w-[18px] h-[18px] shrink-0" />
              <span>Help &amp; Guide</span>
            </button>
            <button
              type="button"
              onClick={() => startTour(0)}
              className="w-full min-h-[40px] px-3.5 py-2 rounded-xl flex items-center gap-3 text-xs font-medium text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>{tourCompleted ? 'Replay Guided Tour' : 'Start Guided Tour'}</span>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <button
            type="button"
            onClick={() => {
              const firstLocked = state.apps.find((a) => a.locked) || state.apps[0];
              if (firstLocked) handleLaunchGateDirect(firstLocked);
            }}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <ScanFace className="w-4 h-4" />
            Test Face-Scan Gate
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('setup')}
            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            {state.faceProfile.previewDataUrl ? (
              <img
                src={state.faceProfile.previewDataUrl}
                alt="Parent profile"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-200 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0F1F3D] truncate">
                {state.faceProfile.displayName}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                Parent · Local Profile
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Top App Bar (52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 bg-white/90 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#0F1F3D] text-white flex items-center justify-center shrink-0">
            <Shield className="w-3.5 h-3.5" />
          </div>
          <span className="text-base font-display font-bold text-[#0F1F3D] truncate">
            FaceGuard Kids
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('help')}
            aria-label="Help and guided tour"
            className={`min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'help'
                ? 'bg-slate-100 text-[#0F1F3D]'
                : 'text-slate-500 hover:bg-slate-100 hover:text-[#0F1F3D]'
            }`}
          >
            <HelpCircle className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              const firstLocked = state.apps.find((a) => a.locked) || state.apps[0];
              if (firstLocked) handleLaunchGateDirect(firstLocked);
            }}
            className="min-h-[36px] px-3 rounded-lg bg-[#0F1F3D] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ScanFace className="w-3.5 h-3.5" />
            Test Scan
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-[252px] pb-24 lg:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {activeTab === 'dashboard' && (
            <DashboardView
              apps={state.apps}
              logs={state.logs}
              settings={state.settings}
              faceProfile={state.faceProfile}
              nowMs={nowMs}
              onToggleLock={handleToggleLock}
              onRevokeGrace={handleRevokeGrace}
              onSelectAppRule={(app) => setSelectedRuleAppId(app.id)}
              onLaunchGate={handleLaunchGateDirect}
              onOpenLauncher={() => setActiveTab('launcher')}
              onOpenSetupWizard={() => setWizardStep(2)}
            />
          )}

          {activeTab === 'schedules' && (
            <SchedulesView
              apps={state.apps}
              settings={state.settings}
              onUpdateSettings={handleUpdateSettings}
              onSelectAppRule={(app) => setSelectedRuleAppId(app.id)}
              onToggleSchedule={handleToggleSchedule}
            />
          )}

          {activeTab === 'launcher' && (
            <ChildLauncher
              apps={state.apps}
              settings={state.settings}
              nowMs={nowMs}
              activeAppId={activeChildAppId}
              onTapApp={handleTapChildApp}
              onCloseActiveApp={() => setActiveChildAppId(null)}
              onLockAndExit={handleRevokeGrace}
            />
          )}

          {activeTab === 'activity' && (
            <ActivityLogView
              logs={state.logs}
              onClearLogs={() => {
                setState((prev) => ({ ...prev, logs: [] }));
                showToast('Activity log cleared');
              }}
            />
          )}

          {activeTab === 'setup' && (
            <SetupView
              account={state.account}
              faceProfile={state.faceProfile}
              settings={state.settings}
              permissions={state.permissions}
              onOpenWizard={(s) => setWizardStep(s)}
              onTogglePermission={handleTogglePermission}
              onUpdateSettings={handleUpdateSettings}
              onResetDemoData={() => {
                localStorage.removeItem(STORAGE_KEY);
                setState(INITIAL_STATE);
                setActiveChildAppId(null);
                showToast('Demo data reset');
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'help' && (
            <HelpView
              tourCompleted={tourCompleted}
              usingDefaultPin={state.account.usingDefaultPin}
              onStartTour={startTour}
              onNavigate={setActiveTab}
              onOpenWizard={(s) => setWizardStep(s)}
              onLaunchTestGate={() => {
                const firstLocked = state.apps.find((a) => a.locked) || state.apps[0];
                if (firstLocked) handleLaunchGateDirect(firstLocked);
              }}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar (64px) — combined sticky bars = 116px (< 15% of 812px+) */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 pb-safe"
      >
        <div className="grid grid-cols-5 h-[60px] items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-[#0F1F3D]' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                <span className="text-[10px] font-medium tracking-tight">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Per-App Rule Editor Drawer */}
      {selectedRuleApp && (
        <AppRuleDrawer
          app={selectedRuleApp}
          onClose={() => setSelectedRuleAppId(null)}
          onSave={handleSaveRule}
          onTestGate={(updated) => {
            setSelectedRuleAppId(null);
            handleLaunchGateDirect(updated);
          }}
        />
      )}

      {/* Full-Screen Face-Scan Gate Overlay */}
      {gateApp && (
        <FaceScanGate
          app={gateApp}
          lockReasonLabel={gateReason}
          faceProfile={state.faceProfile}
          account={state.account}
          settings={state.settings}
          onCancel={() => setGateAppId(null)}
          onVerified={handleGateVerified}
          onBlocked={handleGateBlocked}
        />
      )}

      {/* Parent Onboarding / Face Enrollment Wizard */}
      {wizardStep !== null && (
        <OnboardingWizard
          initialStep={wizardStep}
          account={state.account}
          faceProfile={state.faceProfile}
          permissions={state.permissions}
          initialChildName={state.settings.childName}
          onClose={() => setWizardStep(null)}
          onComplete={({ account, faceProfile, permissions, childName }) => {
            setState((prev) => ({
              ...prev,
              account: account || prev.account,
              faceProfile: faceProfile || prev.faceProfile,
              permissions: permissions || prev.permissions,
              settings: childName ? { ...prev.settings, childName } : prev.settings,
              onboardingCompleted: true,
            }));
            setWizardStep(null);
            showToast('Parent setup & face profile saved locally');
          }}
        />
      )}

      {/* Interactive WalkMe Guided Tour */}
      {tourIndex !== null && !gateApp && wizardStep === null && (
        <WalkthroughTour
          stepIndex={tourIndex}
          onStepChange={changeTourStep}
          onClose={() => setTourIndex(null)}
          onFinish={finishTour}
          onTriggerAction={(stepId) => {
            if (stepId === 'gate') {
              const firstLocked = state.apps.find((a) => a.locked) || state.apps[0];
              if (firstLocked) handleLaunchGateDirect(firstLocked);
            } else if (stepId === 'setup') {
              setWizardStep(1);
            }
          }}
        />
      )}

      {/* Quiet Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[70] bg-[#0F1F3D] text-white px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg whitespace-nowrap animate-fade-up"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
