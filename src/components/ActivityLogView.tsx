import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  Settings2,
  ShieldAlert,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { ActivityLogEntry } from '../types';
import { formatClockTimestamp, formatRelativeTime } from '../utils/security';

interface ActivityLogViewProps {
  logs: ActivityLogEntry[];
  onClearLogs: () => void;
}

type LogFilter = 'all' | 'alerts' | 'unlocked' | 'system';

export function ActivityLogView({ logs, onClearLogs }: ActivityLogViewProps) {
  const [filter, setFilter] = useState<LogFilter>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    return logs.filter((entry) => {
      if (filter === 'alerts') return entry.type === 'blocked_face' || entry.type === 'blocked_pin';
      if (filter === 'unlocked') return entry.type === 'unlocked_face' || entry.type === 'unlocked_pin';
      if (filter === 'system') return entry.type === 'app_opened' || entry.type === 'rule_changed';
      return true;
    });
  }, [logs, filter]);

  const handleExportCsv = () => {
    const header = 'Timestamp,App,Event,Actor,Summary,Detail';
    const rows = filtered.map((l) =>
      [
        new Date(l.timestamp).toISOString(),
        `"${l.appName.replace(/"/g, '""')}"`,
        l.type,
        l.actor,
        `"${l.summary.replace(/"/g, '""')}"`,
        `"${(l.detail || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faceguard-activity-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderIcon = (type: ActivityLogEntry['type']) => {
    switch (type) {
      case 'blocked_face':
      case 'blocked_pin':
        return (
          <div className="w-9 h-9 rounded-xl bg-[#FEF2F2] text-[#E14D43] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
        );
      case 'unlocked_face':
        return (
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        );
      case 'unlocked_pin':
        return (
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
        );
      case 'rule_changed':
        return (
          <div className="w-9 h-9 rounded-xl bg-[#0F1F3D]/5 text-[#0F1F3D] flex items-center justify-center shrink-0">
            <Settings2 className="w-4 h-4" />
          </div>
        );
      default:
        return (
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
        );
    }
  };

  const alertCount = logs.filter((l) => l.type === 'blocked_face' || l.type === 'blocked_pin').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#0F1F3D]">
            Activity &amp; Attempt Log
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Chronological record of verified unlocks, allowed app launches, and blocked unauthorized attempts.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F1F3D] hover:bg-slate-50 transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          {confirmClear ? (
            <button
              type="button"
              onClick={() => {
                onClearLogs();
                setConfirmClear(false);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#E14D43] text-white text-xs font-semibold hover:bg-red-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              Confirm Clear
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={logs.length === 0}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:text-[#991B1B] hover:border-red-200 transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
            {(
              [
                { id: 'all', label: `All (${logs.length})` },
                { id: 'alerts', label: `Blocked (${alertCount})` },
                { id: 'unlocked', label: 'Unlocked' },
                { id: 'system', label: 'Apps & Rules' },
              ] as { id: LogFilter; label: string }[]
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

          <p className="text-xs text-slate-400">Stored locally on device</p>
        </div>

        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-semibold text-[#0F1F3D]">No activity events yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Open a locked app inside the Child Mode Launcher to generate live scan events.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((entry) => {
              const isAlert = entry.type === 'blocked_face' || entry.type === 'blocked_pin';
              return (
                <div key={entry.id} className="px-4 sm:px-5 py-4 flex items-start gap-3.5">
                  {renderIcon(entry.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                      <p
                        className={`text-sm font-semibold ${
                          isAlert ? 'text-[#991B1B]' : 'text-[#0F1F3D]'
                        }`}
                      >
                        {entry.summary}
                      </p>
                      <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                        {formatClockTimestamp(entry.timestamp)} · {formatRelativeTime(entry.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      {entry.appName} · {entry.actor}
                      {entry.detail ? ` · ${entry.detail}` : ''}
                    </p>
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
