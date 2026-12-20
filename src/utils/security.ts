import { AppRule, GlobalSettings } from '../types';

/**
 * Generates a random hex salt for local credential hashing.
 */
export function generateSalt(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Computes a salted SHA-256 hash entirely on-device using Web Crypto API.
 * Falls back to a deterministic mixing hash only if SubtleCrypto is unavailable.
 */
export async function hashSecret(secret: string, salt: string): Promise<string> {
  const payload = `${salt}:${secret}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h1 = 0xdeadbeef ^ payload.length;
  let h2 = 0x41c6ce57 ^ payload.length;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

/**
 * Extracts a compact local facial-region luminance + color histogram vector from a video frame.
 * Zero biometric data leaves the device.
 */
export function extractLocalFrameSignature(video: HTMLVideoElement): {
  signature: number[];
  dataUrl: string;
} | null {
  if (!video.videoWidth || !video.videoHeight) return null;

  const canvas = document.createElement('canvas');
  const size = 96;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  // Center-crop square frame mirrored to match front camera preview
  const minDim = Math.min(video.videoWidth, video.videoHeight);
  const sx = (video.videoWidth - minDim) / 2;
  const sy = (video.videoHeight - minDim) / 2;

  ctx.save();
  ctx.translate(size, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, minDim, minDim, 0, 0, size, size);
  ctx.restore();

  const img = ctx.getImageData(20, 14, 56, 68).data;
  const bins = 24;
  const hist = new Array(bins).fill(0);
  const pixelCount = img.length / 4;

  for (let i = 0; i < img.length; i += 4) {
    const r = img[i];
    const g = img[i + 1];
    const b = img[i + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    hist[Math.min(7, Math.floor((luma / 256) * 8))] += 1;
    hist[8 + Math.min(7, Math.floor((r / 256) * 8))] += 1;
    hist[16 + Math.min(7, Math.floor((b / 256) * 8))] += 1;
  }

  const normalized = hist.map((v) => v / Math.max(1, pixelCount));

  // Create compact local thumbnail
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = 240;
  thumbCanvas.height = 240;
  const tctx = thumbCanvas.getContext('2d');
  if (tctx) {
    tctx.save();
    tctx.translate(240, 0);
    tctx.scale(-1, 1);
    tctx.drawImage(video, sx, sy, minDim, minDim, 0, 0, 240, 240);
    tctx.restore();
  }

  return {
    signature: normalized,
    dataUrl: thumbCanvas.toDataURL('image/jpeg', 0.72),
  };
}

/**
 * Compares two local histogram signatures with cosine similarity (0 to 1).
 */
export function compareSignatures(a: number[] | null, b: number[] | null): number {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (!magA || !magB) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * Helper to check if current time falls within an "HH:MM" window (supports overnight windows).
 */
export function isTimeInWindow(now: Date, startTime: string, endTime: string): boolean {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;

  if (startMins <= endMins) {
    return currentMins >= startMins && currentMins <= endMins;
  }
  // Overnight window (e.g. 21:00 to 07:00)
  return currentMins >= startMins || currentMins <= endMins;
}

export interface LockEvaluation {
  isBlocked: boolean;
  reason: 'grace_active' | 'allowed' | 'manual_lock' | 'outside_schedule' | 'daily_limit' | 'bedtime';
  label: string;
  graceRemainingMs: number;
}

/**
 * Determines whether tapping an app should launch directly or trigger the Face-Scan Gate.
 */
export function evaluateAppLock(app: AppRule, settings: GlobalSettings, nowMs = Date.now()): LockEvaluation {
  const now = new Date(nowMs);

  // Active grace period overrides lock
  if (app.graceUnlockedUntil && app.graceUnlockedUntil > nowMs) {
    return {
      isBlocked: false,
      reason: 'grace_active',
      label: 'Unlocked (Grace)',
      graceRemainingMs: app.graceUnlockedUntil - nowMs,
    };
  }

  // Global bedtime lock for restricted apps
  if (settings.bedtimeEnabled && app.locked && isTimeInWindow(now, settings.bedtimeStart, settings.bedtimeEnd)) {
    return {
      isBlocked: true,
      reason: 'bedtime',
      label: `Bedtime (${settings.bedtimeStart}–${settings.bedtimeEnd})`,
      graceRemainingMs: 0,
    };
  }

  // Daily time cap exceeded
  if (app.dailyLimitMinutes > 0 && app.usedMinutesToday >= app.dailyLimitMinutes) {
    return {
      isBlocked: true,
      reason: 'daily_limit',
      label: 'Daily limit reached',
      graceRemainingMs: 0,
    };
  }

  // Schedule check
  if (app.schedule.enabled) {
    const dayAllowed = app.schedule.days.includes(now.getDay());
    const inHours = isTimeInWindow(now, app.schedule.startTime, app.schedule.endTime);
    if (!dayAllowed || !inHours) {
      return {
        isBlocked: true,
        reason: 'outside_schedule',
        label: `Allowed ${formatTime12(app.schedule.startTime)}–${formatTime12(app.schedule.endTime)}`,
        graceRemainingMs: 0,
      };
    }
    if (!app.locked) {
      return {
        isBlocked: false,
        reason: 'allowed',
        label: 'In allowed window',
        graceRemainingMs: 0,
      };
    }
  }

  if (app.locked) {
    return {
      isBlocked: true,
      reason: 'manual_lock',
      label: 'Locked by Parent',
      graceRemainingMs: 0,
    };
  }

  return {
    isBlocked: false,
    reason: 'allowed',
    label: 'Open access',
    graceRemainingMs: 0,
  };
}

export function formatTime12(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  let h = parseInt(hStr || '0', 10);
  const m = mStr || '00';
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${suffix}`;
}

export function formatDurationMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatRelativeTime(epochMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - epochMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatClockTimestamp(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
