import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Compass,
  Home,
  ScanFace,
  Settings,
  Smartphone,
} from 'lucide-react';
import {
  ActivityLogEntry,
  AppRule,
  FaceGuardState,
  GlobalSettings,
  NavTab,
  PlanState,
} from './types';
import {
  ASSETS,
  DEFAULT_PARENT_PIN,
  getTrialDaysLeft,
  INITIAL_STATE,
  LIFETIME_PRICE_DISPLAY,
  STORAGE_KEY,
} from './data/seed';
import { evaluateAppLock, hashSecret } from './utils/security';
import { DashboardView } from './components/DashboardView';
import { ChildLauncher } from './components/ChildLauncher';
import { ActivityLogView } from './components/ActivityLogView';
import { SettingsView } from './components/SettingsView';
import { AppRuleDrawer } from './components/AppRuleDrawer';
import { FaceScanGate } from './components/FaceScanGate';
import { OnboardingWizard } from './components/OnboardingWizard';
import { UpgradeModal } from './components/UpgradeModal';
import { TOUR_STEPS, WalkthroughTour } from './components/WalkthroughTour';

const TOUR_STORAGE_KEY = 'faceguard_tour_completed_v2';

function loadInitialState(): FaceGuardState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as FaceGuardState;
    if (!parsed.apps || !parsed.settings || !parsed.account || !parsed.plan) {
      return INITIAL_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_STATE;
  }
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'launcher', label: 'Test Lock', icon: Smartphone },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [state, setState] = useState<FaceGuardState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Modals / Overlays
  const [selectedRuleAppId, setSelectedRuleAppId] = useState<string | null>(null);
  const [gateAppId, setGateAppId] = useState<string | null>(null);
  const [gateReason, setGateReason] = useState<string>('Locked by Parent');
  const [activeChildAppId, setActiveChildAppId] = useState<string | null>(null);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);
  const [tourIndex, setTourIndex] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  const openUpgrade = useCallback((reason?: string) => {
    setUpgradeReason(reason);
    setUpgradeOpen(true);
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
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    showToast('Tour done — you are all set!');
  }, [showToast]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Ensure default PIN hash is initialized locally via Web Crypto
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

  // Save state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Auto-expire grace period timers every second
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
      ].slice(0, 120),
    }));
  }, []);

  const handleToggleLock = (appId: string, nextLocked: boolean) => {
    const app = state.apps.find((a) => a.id === appId);
    if (!app) return;

    // Enforce free 2-app limit when trial has ended
    if (nextLocked && state.plan.status === 'expired_free') {
      const currentlyLocked = state.apps.filter((a) => a.locked).length;
      if (currentlyLocked >= state.plan.freeAppLimit) {
        openUpgrade(
          `Your free plan keeps ${state.plan.freeAppLimit} apps locked. Pay ${LIFETIME_PRICE_DISPLAY} once to lock as many apps as you like.`
        );
        return;
      }
    }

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
      summary: nextLocked ? `You locked ${app.name}` : `You opened ${app.name}`,
      detail: nextLocked ? 'Requires your face or PIN.' : 'Opens freely.',
    });
    showToast(nextLocked ? `${app.name} locked` : `${app.name} opened`);
  };

  const handleSaveRule = (updated: AppRule) => {
    const prevApp = state.apps.find((a) => a.id === updated.id);
    if (
      prevApp &&
      !prevApp.locked &&
      updated.locked &&
      state.plan.status === 'expired_free' &&
      state.apps.filter((a) => a.locked).length >= state.plan.freeAppLimit
    ) {
      setSelectedRuleAppId(null);
      openUpgrade(`Pay ${LIFETIME_PRICE_DISPLAY} once to lock more than ${state.plan.freeAppLimit} apps.`);
      return;
    }

    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) => (a.id === updated.id ? updated : a)),
    }));
    appendLog({
      appId: updated.id,
      appName: updated.name,
      type: 'rule_changed',
      actor: 'Parent',
      summary: `Updated ${updated.name}`,
      detail: updated.dailyLimitMinutes > 0 ? `Limit: ${updated.dailyLimitMinutes} min/day` : 'No daily limit',
    });
    setSelectedRuleAppId(null);
    showToast(`Saved ${updated.name}`);
  };

  const handleRevokeGrace = (appId: string) => {
    const app = state.apps.find((a) => a.id === appId);
    if (!app) return;
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) => (a.id === appId ? { ...a, graceUnlockedUntil: null } : a)),
    }));
    if (activeChildAppId === appId) setActiveChildAppId(null);
    showToast(`${app.name} locked again`);
  };

  const handleUpdateSettings = (patch: Partial<GlobalSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    showToast('Saved');
  };

  const handlePurchaseLifetime = () => {
    setState((prev) => ({
      ...prev,
      plan: {
        ...prev.plan,
        status: 'lifetime',
        purchasedAt: Date.now(),
      },
    }));
    setUpgradeOpen(false);
    appendLog({
      appId: 'faceguard',
      appName: 'FaceGuard Kids',
      type: 'rule_changed',
      actor: 'Parent',
      summary: 'Unlocked full version forever',
      detail: `One-time purchase (${LIFETIME_PRICE_DISPLAY} INR) · Preview checkout`,
    });
    showToast(`Full version unlocked forever (${LIFETIME_PRICE_DISPLAY})!`);
  };

  const handleRestorePurchase = () => {
    if (state.plan.status === 'lifetime' || state.plan.purchasedAt) {
      setState((prev) => ({
        ...prev,
        plan: { ...prev.plan, status: 'lifetime' },
      }));
      setUpgradeOpen(false);
      showToast('Purchase restored — full version active');
    } else {
      showToast('No previous purchase found in this preview');
    }
  };

  const handleSetPlanStatus = (status: PlanState['status']) => {
    setState((prev) => ({
      ...prev,
      plan: {
        ...prev.plan,
        status,
        trialStartedAt: status === 'trial' ? Date.now() : prev.plan.trialStartedAt,
        purchasedAt: status === 'lifetime' ? prev.plan.purchasedAt || Date.now() : prev.plan.purchasedAt,
      },
    }));
    const label =
      status === 'trial'
        ? 'Previewing 7-day free trial'
        : status === 'expired_free'
        ? 'Previewing post-trial free plan (2 locks max)'
        : 'Previewing unlocked forever plan';
    showToast(label);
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
        detail: evaluation.reason === 'grace_active' ? 'Parent allowed temporarily.' : 'Allowed app.',
      });
    }
  };

  const handleLaunchGateDirect = (app: AppRule) => {
    const evaluation = evaluateAppLock(app, state.settings, Date.now());
    setGateReason(evaluation.isBlocked ? evaluation.label : 'Preview lock screen');
    setGateAppId(app.id);
  };

  const handleGateVerified = (method: 'face' | 'pin') => {
    const app = state.apps.find((a) => a.id === gateAppId);
    if (!app) return;
    const mins = state.settings.gracePeriodMinutes || 15;
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.id === app.id ? { ...a, graceUnlockedUntil: Date.now() + mins * 60 * 1000 } : a
      ),
    }));
    appendLog({
      appId: app.id,
      appName: app.name,
      type: method === 'face' ? 'unlocked_face' : 'unlocked_pin',
      actor: 'Parent',
      summary:
        method === 'face' ? `You unlocked ${app.name}` : `You unlocked ${app.name} with PIN`,
      detail: `Open for ${mins} minutes.`,
    });
    setGateAppId(null);
    setActiveTab('launcher');
    setActiveChildAppId(app.id);
    showToast(`${app.name} unlocked for ${mins} min`);
  };

  const handleGateBlocked = (method: 'face' | 'pin', detail: string) => {
    const app = state.apps.find((a) => a.id === gateAppId);
    if (!app) return;
    appendLog({
      appId: app.id,
      appName: app.name,
      type: method === 'face' ? 'blocked_face' : 'blocked_pin',
      actor: 'Child',
      summary: method === 'face' ? `Blocked on ${app.name}` : `Wrong PIN on ${app.name}`,
      detail,
    });
  };

  const selectedRuleApp = selectedRuleAppId
    ? state.apps.find((a) => a.id === selectedRuleAppId) || null
    : null;
  const gateApp = gateAppId ? state.apps.find((a) => a.id === gateAppId) || null : null;
  const daysLeft = getTrialDaysLeft(state.plan, nowMs);

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#0F1F3D] flex flex-col lg:flex-row">
      {/* Clean Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[236px] lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200/80 z-30">
        <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-2.5">
          <img
            src={ASSETS.brandLogo}
            alt="FaceGuard Kids logo"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-xl object-cover shadow-xs shrink-0"
          />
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
                className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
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

          <div className="pt-3 mt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => startTour(0)}
              className="w-full min-h-[40px] px-3.5 py-2 rounded-xl flex items-center gap-3 text-xs font-medium text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>Quick Tour</span>
            </button>
          </div>
        </nav>

        {/* Bottom Trial / Unlock Action */}
        <div className="p-4 border-t border-slate-100 space-y-2.5">
          {state.plan.status !== 'lifetime' ? (
            <button
              type="button"
              onClick={() => openUpgrade()}
              className="w-full min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Unlock Forever · {LIFETIME_PRICE_DISPLAY}
            </button>
          ) : (
            <p className="text-xs font-medium text-emerald-700 text-center py-1">
              Full version unlocked
            </p>
          )}

          {state.plan.status === 'trial' && (
            <p className="text-[11px] text-slate-400 text-center tabular-nums">
              {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left in free trial
            </p>
          )}
        </div>
      </aside>

      {/* Simple Mobile Top Bar (52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 bg-white/95 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={ASSETS.brandLogo}
            alt="FaceGuard Kids logo"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover shrink-0"
          />
          <span className="text-base font-display font-bold text-[#0F1F3D] truncate">
            FaceGuard Kids
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => startTour(0)}
            aria-label="Start quick tour"
            className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <Compass className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              const firstLocked = state.apps.find((a) => a.locked) || state.apps[0];
              if (firstLocked) handleLaunchGateDirect(firstLocked);
            }}
            className="min-h-[36px] px-3 rounded-lg bg-[#0F1F3D] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ScanFace className="w-3.5 h-3.5" />
            Test Lock
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-[236px] pb-24 lg:pb-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {activeTab === 'home' && (
            <DashboardView
              apps={state.apps}
              settings={state.settings}
              plan={state.plan}
              nowMs={nowMs}
              onToggleLock={handleToggleLock}
              onRevokeGrace={handleRevokeGrace}
              onSelectAppRule={(app) => setSelectedRuleAppId(app.id)}
              onOpenLauncher={() => setActiveTab('launcher')}
              onOpenUpgrade={openUpgrade}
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
                showToast('Activity cleared');
              }}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              account={state.account}
              faceProfile={state.faceProfile}
              settings={state.settings}
              plan={state.plan}
              nowMs={nowMs}
              onOpenWizard={(s) => setWizardStep(s)}
              onUpdateSettings={handleUpdateSettings}
              onOpenUpgrade={() => openUpgrade()}
              onRestorePurchase={handleRestorePurchase}
              onSetPlanStatus={handleSetPlanStatus}
              onStartTour={() => startTour(0)}
              onResetDemoData={() => {
                localStorage.removeItem(STORAGE_KEY);
                setState(INITIAL_STATE);
                setActiveChildAppId(null);
                showToast('App reset to defaults');
              }}
              onNotify={showToast}
            />
          )}
        </div>
      </main>

      {/* Simple 4-Tab Mobile Bottom Bar (60px) */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 pb-safe"
      >
        <div className="grid grid-cols-4 h-[60px] items-center">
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
                <span className="text-[11px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Per-App Rule Editor */}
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

      {/* Full-Screen Face-Scan Lock Gate */}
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

      {/* Setup Wizard (Face + PIN) */}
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
            showToast('Saved on this phone');
          }}
        />
      )}

      {/* Affordable One-Time Upgrade Modal */}
      {upgradeOpen && (
        <UpgradeModal
          plan={state.plan}
          nowMs={nowMs}
          reason={upgradeReason}
          onClose={() => setUpgradeOpen(false)}
          onPurchase={handlePurchaseLifetime}
          onRestore={handleRestorePurchase}
        />
      )}

      {/* Short 4-Step Guided Tour */}
      {tourIndex !== null && !gateApp && wizardStep === null && !upgradeOpen && (
        <WalkthroughTour
          stepIndex={tourIndex}
          onStepChange={changeTourStep}
          onClose={() => setTourIndex(null)}
          onFinish={finishTour}
        />
      )}

      {/* Quiet Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[75] bg-[#0F1F3D] text-white px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg whitespace-nowrap animate-fade-up"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
