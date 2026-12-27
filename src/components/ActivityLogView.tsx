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

type LogFilter = 'all' | 'blocked';

export function ActivityLogView({ logs, onClearLogs }: ActivityLogViewProps) {
  const [filter, setFilter] = useState<LogFilter>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const blockedCount = useMemo(
    () => logs.filter((l) => l.type === 'blocked_face' || l.type === 'blocked_pin').length,
    [logs]
  );

  const filtered = useMemo(() => {
    if (filter === 'blocked') {
      return logs.filter((l) => l.type === 'blocked_face' || l.type === 'blocked_pin');
    }
    return logs;
  }, [logs, filter]);

  const handleExportCsv = () => {
    const header = 'Time,App,Event,Summary,Details';
    const rows = filtered.map((l) =>
      [
        new Date(l.timestamp).toISOString(),
        `"${l.appName.replace(/"/g, '""')}"`,
        l.type,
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
    if (type === 'blocked_face' || type === 'blocked_pin') {
      return (
        <div className="w-9 h-9 rounded-xl bg-[#FEF2F2] text-[#E14D43] flex items-center justify-center shrink-0">
          <ShieldAlert className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'unlocked_face') {
      return (
        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'unlocked_pin') {
      return (
        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
          <KeyRound className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'rule_changed') {
      return (
        <div className="w-9 h-9 rounded-xl bg-[#0F1F3D]/5 text-[#0F1F3D] flex items-center justify-center shrink-0">
          <Settings2 className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
        <Smartphone className="w-4 h-4" />
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#0F1F3D]">Activity</h1>
          <p className="text-sm text-slate-500 mt-1">
            See which apps were opened, unlocked, or blocked.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0F1F3D] hover:bg-slate-50 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Save CSV
          </button>

          {confirmClear ? (
            <button
              type="button"
              onClick={() => {
                onClearLogs();
                setConfirmClear(false);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#E14D43] text-white text-xs font-semibold hover:bg-red-700 cursor-pointer whitespace-nowrap"
            >
              Confirm Clear
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={logs.length === 0}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:text-[#991B1B] hover:border-red-200 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === 'all'
                  ? 'bg-white text-[#0F1F3D] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F1F3D]'
              }`}
            >
              All ({logs.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('blocked')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === 'blocked'
                  ? 'bg-white text-[#991B1B] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F1F3D]'
              }`}
            >
              Blocked ({blockedCount})
            </button>
          </div>
          <span className="text-xs text-slate-400">Kept on this phone</span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-semibold text-[#0F1F3D]">Nothing here yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Open Test Lock and tap a locked app to see events appear here.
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
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5">
                      <p className={`text-sm font-semibold ${isAlert ? 'text-[#991B1B]' : 'text-[#0F1F3D]'}`}>
                        {entry.summary}
                      </p>
                      <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                        {formatClockTimestamp(entry.timestamp)} · {formatRelativeTime(entry.timestamp)}
                      </span>
                    </div>
                    {entry.detail && (
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{entry.detail}</p>
                    )}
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
