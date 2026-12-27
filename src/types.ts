export type NavTab = 'home' | 'launcher' | 'activity' | 'settings';

export type AppCategory = 'Video' | 'Games' | 'Social' | 'Browser' | 'Messaging' | 'Education' | 'Utilities';

export type LogEventType = 'unlocked_face' | 'unlocked_pin' | 'blocked_face' | 'blocked_pin' | 'app_opened' | 'rule_changed';

export type LicenseStatus = 'trial' | 'expired_free' | 'lifetime';

export interface PlanState {
  status: LicenseStatus;
  trialStartedAt: number; // epoch ms
  trialDays: number;      // 7
  purchasedAt: number | null;
  productId: string;      // 'faceguard_lifetime_unlock'
  freeAppLimit: number;   // 2 apps free after trial expires
}

export interface ScheduleWindow {
  enabled: boolean;
  startTime: string; // "HH:MM" 24-hour
  endTime: string;   // "HH:MM" 24-hour
  days: number[];    // 0 = Sun ... 6 = Sat
}

export interface AppRule {
  id: string;
  name: string;
  bundleId: string;
  category: AppCategory;
  iconKey:
    | 'youtube'
    | 'tiktok'
    | 'roblox'
    | 'instagram'
    | 'chrome'
    | 'minecraft'
    | 'netflix'
    | 'discord'
    | 'snapchat'
    | 'messages'
    | 'khan'
    | 'calculator';
  brandColor: string;
  locked: boolean;
  alwaysLockOutsideSchedule: boolean;
  dailyLimitMinutes: number; // 0 = unlimited
  usedMinutesToday: number;
  schedule: ScheduleWindow;
  allowPinFallback: boolean;
  graceUnlockedUntil: number | null; // epoch ms when grace expires
}

export interface ActivityLogEntry {
  id: string;
  timestamp: number;
  appId: string;
  appName: string;
  type: LogEventType;
  actor: 'Parent' | 'Child' | 'System';
  summary: string;
  detail?: string;
}

export interface FaceProfile {
  enrolled: boolean;
  enrolledAt: number;
  displayName: string;
  previewDataUrl: string | null; // local data URL only — never uploaded
  signature: number[] | null;    // normalized local RGB/luma histogram vector
  livenessRequired: boolean;
  source: 'camera' | 'sample';
}

export interface PermissionItem {
  id: 'usage' | 'overlay' | 'camera' | 'notifications';
  title: string;
  description: string;
  platformNote: string;
  granted: boolean;
  required: boolean;
}

export interface ParentAccount {
  email: string;
  passwordHash: string;
  pinHash: string;
  salt: string;
  usingDefaultPin: boolean;
  createdAt: number;
}

export interface GlobalSettings {
  gracePeriodMinutes: number; // 0 = manual re-lock only, else 5/15/30/60
  childName: string;
  bedtimeEnabled: boolean;
  bedtimeStart: string; // "21:00"
  bedtimeEnd: string;   // "07:00"
  livenessBlinkRequired: boolean;
  soundAlertsEnabled: boolean;
}

export interface FaceGuardState {
  account: ParentAccount;
  faceProfile: FaceProfile;
  settings: GlobalSettings;
  plan: PlanState;
  permissions: PermissionItem[];
  apps: AppRule[];
  logs: ActivityLogEntry[];
  onboardingCompleted: boolean;
}
