import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import { ASSETS } from '../data/seed';
import storeListingRaw from '../../playstore/STORE_LISTING.md?raw';
import privacyPolicyRaw from '../../playstore/PRIVACY_POLICY.md?raw';
import appJsonRaw from '../../playstore/app.json?raw';
import easJsonRaw from '../../playstore/eas.json?raw';
import appLockKotlinRaw from '../../playstore/android-bridge/AppLockModule.kt?raw';

interface LaunchKitViewProps {
  onBack: () => void;
  onNotify: (msg: string) => void;
}

type DocTab = 'listing' | 'privacy' | 'appjson' | 'easjson' | 'kotlin';

const CHECKLIST_KEY = 'faceguard_playstore_checklist_v1';

const LAUNCH_STEPS = [
  {
    id: 'account',
    title: 'Register Google Play Developer account',
    detail: 'One-time $25 fee at Google Play Console with identity verification.',
  },
  {
    id: 'expo',
    title: 'Create standalone Expo / Android build project',
    detail: 'Copy app.json, eas.json, and AppLockModule.kt into your native project.',
  },
  {
    id: 'aab',
    title: 'Build signed Android App Bundle (.aab)',
    detail: 'Run eas build --platform android --profile production.',
  },
  {
    id: 'privacy',
    title: 'Host Privacy Policy at a public HTTPS URL',
    detail: 'Replace [YOUR_NAME_OR_COMPANY] and [YOUR_SUPPORT_EMAIL] first.',
  },
  {
    id: 'forms',
    title: 'Complete Data Safety & prominent disclosure forms',
    detail: 'Declare local-only camera use, Usage Access, and Display Over Other Apps.',
  },
  {
    id: 'assets',
    title: 'Upload icon, feature graphic & 2+ phone screenshots',
    detail: 'Use the generated Play Store icon and feature graphic below.',
  },
  {
    id: 'closed',
    title: 'Complete Closed Testing & submit to Production',
    detail: 'Required for new personal Play Console accounts (14 days with 12 testers).',
  },
];

const DOCS: Record<
  DocTab,
  { label: string; filename: string; mime: string; content: string; isCode: boolean }
> = {
  listing: {
    label: 'Store Listing',
    filename: 'STORE_LISTING.md',
    mime: 'text/markdown;charset=utf-8',
    content: storeListingRaw,
    isCode: false,
  },
  privacy: {
    label: 'Privacy Policy',
    filename: 'PRIVACY_POLICY.md',
    mime: 'text/markdown;charset=utf-8',
    content: privacyPolicyRaw,
    isCode: false,
  },
  appjson: {
    label: 'app.json',
    filename: 'app.json',
    mime: 'application/json;charset=utf-8',
    content: appJsonRaw,
    isCode: true,
  },
  easjson: {
    label: 'eas.json',
    filename: 'eas.json',
    mime: 'application/json;charset=utf-8',
    content: easJsonRaw,
    isCode: true,
  },
  kotlin: {
    label: 'AppLockModule.kt',
    filename: 'AppLockModule.kt',
    mime: 'text/plain;charset=utf-8',
    content: appLockKotlinRaw,
    isCode: true,
  },
};

export function LaunchKitView({ onBack, onNotify }: LaunchKitViewProps) {
  const [activeDoc, setActiveDoc] = useState<DocTab>('listing');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_KEY);
      return saved ? (JSON.parse(saved) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checked));
    } catch {
      // Ignore storage errors
    }
  }, [checked]);

  const completedCount = LAUNCH_STEPS.filter((s) => checked[s.id]).length;
  const pct = Math.round((completedCount / LAUNCH_STEPS.length) * 100);
  const doc = DOCS[activeDoc];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(doc.content);
      setCopiedId(activeDoc);
      onNotify(`Copied ${doc.filename}`);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onNotify('Copy unavailable in this browser');
    }
  };

  const handleDownloadText = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded ${filename}`);
  };

  const handleDownloadExactPng = (
    src: string,
    targetW: number,
    targetH: number,
    filename: string,
    fit: 'cover' | 'contain' = 'cover'
  ) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        onNotify('Could not prepare image in this browser');
        return;
      }
      ctx.fillStyle = '#072252';
      ctx.fillRect(0, 0, targetW, targetH);

      const scale =
        fit === 'cover'
          ? Math.max(targetW / img.width, targetH / img.height)
          : Math.min(targetW / img.width, targetH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (targetW - drawW) / 2;
      const dy = (targetH - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            onNotify('Could not export PNG');
            return;
          }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          a.click();
          URL.revokeObjectURL(url);
          onNotify(`Downloaded ${filename} (${targetW}×${targetH} PNG)`);
        },
        'image/png',
        1
      );
    };
    img.onerror = () => {
      onNotify('Failed to load source image');
    };
    img.src = src;
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0F1F3D] transition-colors cursor-pointer mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Setup &amp; Security
          </button>
          <h1 className="text-2xl font-display font-bold text-[#0F1F3D]">
            Google Play Launch Kit
          </h1>
          <p className="text-sm text-slate-500">
            Ready-to-use store assets, listing copy, Privacy Policy, Expo config, and Android Kotlin bridge starter.
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <p className="text-xs text-slate-500">Checklist Progress</p>
          <p className="text-xl font-display font-bold text-[#0F1F3D] tabular-nums">
            {completedCount} / {LAUNCH_STEPS.length}
            <span className="text-xs font-mono text-emerald-700 ml-1.5">{pct}%</span>
          </p>
        </div>
      </div>

      {/* Store Visual Assets Card */}
      <section className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4 items-stretch">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col justify-between gap-3">
          <div className="aspect-square w-full rounded-xl overflow-hidden bg-[#0F1F3D]">
            <img
              src={ASSETS.playstoreIcon}
              alt="FaceGuard Kids Google Play app icon"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F1F3D] truncate">App Icon</p>
              <p className="text-xs text-slate-500">Exact 512×512 PNG · Play Store ready</p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleDownloadExactPng(
                  ASSETS.playstoreIcon,
                  512,
                  512,
                  'faceguard-app-icon-512x512.png',
                  'cover'
                )
              }
              className="min-h-[38px] px-3 rounded-lg bg-[#0F1F3D] text-white text-xs font-semibold hover:bg-[#1A315E] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Save 512×512
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col justify-between gap-3">
          <div className="aspect-[1024/500] w-full rounded-xl overflow-hidden bg-[#0F1F3D]">
            <img
              src={ASSETS.playstoreBanner}
              alt="FaceGuard Kids Google Play feature graphic banner"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F1F3D] truncate">Feature Graphic</p>
              <p className="text-xs text-slate-500">Exact 1024×500 PNG · Play Store ready</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  handleDownloadExactPng(
                    ASSETS.playstoreIcon,
                    1024,
                    500,
                    'faceguard-shield-banner-1024x500.png',
                    'contain'
                  )
                }
                className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-[#0F1F3D] text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Logo Banner
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownloadExactPng(
                    ASSETS.playstoreBanner,
                    1024,
                    500,
                    'faceguard-feature-graphic-1024x500.png',
                    'cover'
                  )
                }
                className="min-h-[38px] px-3 rounded-lg bg-[#0F1F3D] text-white text-xs font-semibold hover:bg-[#1A315E] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save 1024×500
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Launch Checklist */}
      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Rocket className="w-4 h-4 text-[#0F1F3D]" />
            <h2 className="text-base font-display font-bold text-[#0F1F3D]">
              Submission Checklist
            </h2>
          </div>
          <div className="w-28 h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {LAUNCH_STEPS.map((step) => {
            const done = !!checked[step.id];
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setChecked((prev) => ({ ...prev, [step.id]: !done }))}
                className="w-full px-5 py-3.5 flex items-start gap-3.5 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
              >
                <span
                  className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    done
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-semibold ${
                      done ? 'text-slate-400 line-through' : 'text-[#0F1F3D]'
                    }`}
                  >
                    {step.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{step.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Copy & Download Prepared Documents */}
      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {(Object.keys(DOCS) as DocTab[]).map((key) => {
              const item = DOCS[key];
              const active = activeDoc === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveDoc(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-[#0F1F3D] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F1F3D]'
                  }`}
                >
                  {item.isCode ? (
                    <FileCode2 className="w-3.5 h-3.5" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#0F1F3D] hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copiedId === activeDoc ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleDownloadText(doc.filename, doc.content, doc.mime)}
              className="min-h-[38px] px-3 rounded-lg bg-[#0F1F3D] text-white text-xs font-semibold hover:bg-[#1A315E] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download {doc.filename}
            </button>
          </div>
        </div>

        <pre className="p-5 bg-slate-50 text-[#0F1F3D] text-xs font-mono leading-relaxed overflow-x-auto max-h-[420px] whitespace-pre-wrap">
          {doc.content}
        </pre>

        <div className="px-5 py-3 border-t border-slate-100 bg-white flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Also saved in the project folder under <span className="font-mono text-[#0F1F3D]">/playstore/</span> for easy export to GitHub and Expo EAS Build.
          </span>
        </div>
      </section>
    </div>
  );
}
