import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  ChevronDown,
  Compass,
  KeyRound,
  Lock,
  Play,
  RotateCcw,
  ScanFace,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { NavTab } from '../types';
import { DEFAULT_PARENT_PIN } from '../data/seed';

interface HelpViewProps {
  tourCompleted: boolean;
  usingDefaultPin: boolean;
  onStartTour: (startIndex?: number) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenWizard: (step: 1 | 2 | 3) => void;
  onLaunchTestGate: () => void;
}

interface DocTopic {
  id: string;
  category: string;
  title: string;
  body: string;
  steps?: string[];
  actionLabel?: string;
  actionType?: 'tour' | 'dashboard' | 'schedules' | 'launcher' | 'activity' | 'setup' | 'wizard1' | 'wizard2' | 'wizard3' | 'gate';
}

const DOC_TOPICS: DocTopic[] = [
  {
    id: 'nav-overview',
    category: 'Getting Started',
    title: 'How to navigate FaceGuard Kids',
    body: 'On desktop, use the left sidebar to switch between Dashboard, Schedules, Child Launcher, Activity Log, Setup & Security, and Help & Guide. On mobile, the five core screens sit in the bottom thumb bar, and Help is in the top-right corner.',
    steps: [
      'Dashboard: Turn app locks on or off and see daily usage at a glance.',
      'Schedules: Configure grace periods, overnight bedtime lock, and allowed hours.',
      'Child Launcher: Preview how locked apps behave when your child taps them.',
      'Activity Log: Review authorized unlocks and blocked face or PIN attempts.',
      'Setup & Security: Manage your face profile, PIN, permissions, and Play Store kit.',
    ],
    actionLabel: 'Start Interactive Tour',
    actionType: 'tour',
  },
  {
    id: 'face-enrollment',
    category: 'Biometrics & Privacy',
    title: 'Enrolling your parent face locally',
    body: 'Open the Setup Wizard to capture your front-camera facial profile. The app extracts a compact color and luminance descriptor strictly in local browser memory—no photos or biometric templates are uploaded to external servers.',
    steps: [
      'Go to Setup & Security and select Re-scan Face.',
      'Tap Open Front Camera and center your face inside the oval guide.',
      'Tap Scan & Enroll Face and wait until progress reaches 100%.',
      'If testing without a webcam, tap Use Sample Profile to continue.',
    ],
    actionLabel: 'Open Face Enrollment',
    actionType: 'wizard2',
  },
  {
    id: 'app-lock-rules',
    category: 'Controls',
    title: 'Locking apps and setting daily time caps',
    body: 'Every app on the Dashboard includes an instant toggle switch to enable or disable its face-scan lock. Tap any app row to open its full rule editor.',
    steps: [
      'Use the right-side switch to lock or open an app immediately.',
      'Tap the row to adjust the Daily Time Limit slider (0 to 180 minutes).',
      'When daily usage reaches the cap, the Face-Scan Gate locks the app automatically.',
      'Use Search or the All / Locked / Open / Grace filter buttons to narrow long lists.',
    ],
    actionLabel: 'Go to Dashboard',
    actionType: 'dashboard',
  },
  {
    id: 'schedules-grace',
    category: 'Controls',
    title: 'Allowed hours, bedtime lock, and grace periods',
    body: 'Schedules automatically open apps during approved windows (for example, 4:00 PM – 6:00 PM) and lock them outside those hours. Grace periods keep an app unlocked briefly after a verified parent scan so you do not have to re-scan every minute.',
    steps: [
      'Choose a default Parent Unlock Grace Period: 5, 15, 30, 60 minutes, or Until locked.',
      'Enable Overnight Bedtime Lock to restrict all locked apps between your chosen hours.',
      'In App Allowed Windows, emerald bars indicate open hours; tap any row to edit days and times.',
    ],
    actionLabel: 'Open Schedules',
    actionType: 'schedules',
  },
  {
    id: 'child-launcher-gate',
    category: 'Face-Scan Gate',
    title: 'Testing the Child Launcher and live Face-Scan Gate',
    body: 'The Child Launcher simulates your child’s home screen. Locked apps display a small padlock badge. Tapping a locked app immediately launches the full-screen Face-Scan Gate overlay.',
    steps: [
      'Blink once inside the oval frame when prompted for liveness verification.',
      'When testing without a camera or to verify both flows, use Blink & Verify Parent or Simulate Unrecognized Face.',
      'Verified unlocks open the app with a live grace countdown and a Lock & Exit App button.',
      'Unrecognized faces stay blocked and record a coral-red alert in the Activity Log.',
    ],
    actionLabel: 'Preview Face-Scan Gate',
    actionType: 'gate',
  },
  {
    id: 'master-pin',
    category: 'Biometrics & Privacy',
    title: 'Using or changing the 6-digit fallback Master PIN',
    body: `If lighting is poor or a camera cannot verify your face, tap Fallback Parent PIN at the bottom of the lock screen. The default test PIN is ${DEFAULT_PARENT_PIN} until you set your own.`,
    steps: [
      'Go to Setup & Security and select Edit Account & PIN.',
      'Enter and confirm a custom 6-digit numeric PIN.',
      'Your PIN is stored locally as a salted SHA-256 hash—never as plain text.',
      'You can disable PIN fallback on any specific app inside its rule editor.',
    ],
    actionLabel: 'Change Account & PIN',
    actionType: 'wizard1',
  },
  {
    id: 'activity-log',
    category: 'Monitoring',
    title: 'Reading and exporting the Activity & Attempt Log',
    body: 'Every allowed app launch, parent unlock (Face or PIN), rule edit, and blocked access attempt appears in chronological order. Use the Blocked filter to spot unauthorized attempts right away.',
    steps: [
      'Switch tabs between All, Blocked, Unlocked, and Apps & Rules.',
      'Tap Export CSV to download a spreadsheet backup of the currently filtered timeline.',
      'Use Clear (with two-step confirmation) to wipe old entries locally.',
    ],
    actionLabel: 'View Activity Log',
    actionType: 'activity',
  },
  {
    id: 'playstore-export',
    category: 'Publishing',
    title: 'Browser preview vs. Google Play standalone build',
    body: 'This interactive web app lets you test every dashboard control, camera scan, schedule, and log end-to-end. Because browsers cannot lock other phone apps at the OS level, publishing to Google Play requires building the standalone Android App Bundle (.aab) using the included files in Setup & Security → Google Play Launch Kit.',
    steps: [
      'Open Setup & Security → Open Kit to view and download the app icon, banner, store listing, and Privacy Policy.',
      'Copy app.json, eas.json, and AppLockModule.kt into your Expo/React Native Android build project.',
      'Run the EAS production build command listed in the kit to generate your signed .aab.',
    ],
    actionLabel: 'Open Setup & Launch Kit',
    actionType: 'setup',
  },
];

const QUICK_STARTS = [
  {
    num: '01',
    title: 'Set Parent PIN',
    desc: 'Update email and 6-digit fallback Master PIN.',
    icon: KeyRound,
    action: 'wizard1' as const,
  },
  {
    num: '02',
    title: 'Enroll Your Face',
    desc: 'Scan locally with your front camera.',
    icon: ScanFace,
    action: 'wizard2' as const,
  },
  {
    num: '03',
    title: 'Lock & Schedule',
    desc: 'Set daily caps and allowed hours.',
    icon: CalendarClock,
    action: 'schedules' as const,
  },
  {
    num: '04',
    title: 'Test Child View',
    desc: 'Tap a locked app to trigger the gate.',
    icon: Smartphone,
    action: 'launcher' as const,
  },
];

export function HelpView({
  tourCompleted,
  usingDefaultPin,
  onStartTour,
  onNavigate,
  onOpenWizard,
  onLaunchTestGate,
}: HelpViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [openId, setOpenId] = useState<string>('nav-overview');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(DOC_TOPICS.map((t) => t.category)));
    return ['All', ...unique];
  }, []);

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DOC_TOPICS.filter((topic) => {
      if (category !== 'All' && topic.category !== category) return false;
      if (!q) return true;
      return (
        topic.title.toLowerCase().includes(q) ||
        topic.body.toLowerCase().includes(q) ||
        topic.category.toLowerCase().includes(q) ||
        (topic.steps || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  const handleAction = (actionType?: DocTopic['actionType']) => {
    switch (actionType) {
      case 'tour':
        onStartTour(0);
        break;
      case 'dashboard':
        onNavigate('dashboard');
        break;
      case 'schedules':
        onNavigate('schedules');
        break;
      case 'launcher':
        onNavigate('launcher');
        break;
      case 'activity':
        onNavigate('activity');
        break;
      case 'setup':
        onNavigate('setup');
        break;
      case 'wizard1':
        onOpenWizard(1);
        break;
      case 'wizard2':
        onOpenWizard(2);
        break;
      case 'wizard3':
        onOpenWizard(3);
        break;
      case 'gate':
        onLaunchTestGate();
        break;
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header + Interactive Walkthrough CTA Banner */}
      <section className="bg-[#0F1F3D] text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <p className="text-xs font-medium text-emerald-300 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>
              {tourCompleted ? 'Help Center · Tour completed' : 'Help Center · Interactive Walkthrough'}
            </span>
          </p>
          <h1 className="text-2xl sm:text-[28px] font-display font-bold tracking-tight text-balance">
            Learn every screen in under a minute
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Launch the step-by-step guided tour that walks you across each tab live, or search the documentation below whenever you need help.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onStartTour(0)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white text-[#0F1F3D] text-sm font-semibold hover:bg-slate-100 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            {tourCompleted ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            {tourCompleted ? 'Replay Guided Tour' : 'Start Guided Tour'}
          </button>
          <button
            type="button"
            onClick={onLaunchTestGate}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <ScanFace className="w-4 h-4" />
            Try Face Gate
          </button>
        </div>
      </section>

      {/* 4-Step Quick-Start Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {QUICK_STARTS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => handleAction(item.action)}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 text-left hover:border-[#0F1F3D]/30 hover:bg-slate-50/60 transition-colors flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-400 tabular-nums">{item.num}</span>
                <Icon className="w-4 h-4 text-[#0F1F3D]" />
              </div>
              <div>
                <p className="text-sm font-display font-bold text-[#0F1F3D] flex items-center gap-1">
                  <span>{item.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Searchable Documentation Accordion */}
      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#0F1F3D]" />
              <h2 className="text-base font-display font-bold text-[#0F1F3D]">
                Documentation &amp; FAQ
              </h2>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search help topics…"
                className="w-full sm:w-64 h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-[#0F1F3D] placeholder:text-slate-400 focus:bg-white focus:border-[#0F1F3D] outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto w-fit max-w-full">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-white text-[#0F1F3D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F1F3D]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredTopics.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-semibold text-[#0F1F3D]">No matching help topics</p>
            <p className="text-xs text-slate-500 mt-1">
              Try a different keyword such as PIN, schedule, camera, or export.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTopics.map((topic) => {
              const expanded = openId === topic.id;
              return (
                <div key={topic.id}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenId(expanded ? '' : topic.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-400">
                        {topic.category}
                      </p>
                      <p className="text-sm font-semibold text-[#0F1F3D] mt-0.5">
                        {topic.title}
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        expanded ? 'rotate-180 text-[#0F1F3D]' : ''
                      }`}
                    />
                  </button>

                  {expanded && (
                    <div className="px-5 pb-5 pt-0.5 space-y-3 animate-fade-up">
                      <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                        {topic.body}
                      </p>

                      {topic.steps && topic.steps.length > 0 && (
                        <ol className="space-y-1.5 pl-4 list-decimal text-xs sm:text-[13px] text-slate-600 leading-relaxed max-w-3xl">
                          {topic.steps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      )}

                      {topic.actionLabel && topic.actionType && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => handleAction(topic.actionType)}
                            className="min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0F1F3D] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <span>{topic.actionLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quiet Reference Strip */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#0F1F3D]">Privacy &amp; Local Storage</p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Your face descriptor, hashed PIN, schedules, and activity log stay inside this browser. Use Setup &amp; Security → Reset Demo anytime to start fresh.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-[#0F1F3D]/5 text-[#0F1F3D] flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#0F1F3D]">Quick Troubleshooting</p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Camera blocked? Check browser camera permissions or use the built-in test controls.{' '}
              {usingDefaultPin
                ? `Default fallback test PIN: ${DEFAULT_PARENT_PIN}.`
                : 'Your custom 6-digit Master PIN is active.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
