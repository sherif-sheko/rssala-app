export type ScheduleType =
  | "whatsapp"
  | "sms"
  | "call"
  | "email"
  | "reminder";

export type RepeatMode = "none" | "daily" | "weekly" | "monthly";

export type ScheduleStatus = "pending" | "done" | "failed" | "skipped";

export const STATUS_LABELS_AR: Record<ScheduleStatus, string> = {
  pending: "بانتظار الإرسال",
  done: "تم الإرسال",
  failed: "فشل الإرسال",
  skipped: "تم التخطي",
};

export type WhatsappTarget = "contact" | "group" | "multi";

export type AttachmentKind = "image" | "audio";

export interface Attachment {
  uri: string;
  kind: AttachmentKind;
  mimeType?: string;
  durationMs?: number;
}

export interface Recipient {
  phone: string;
  name?: string;
}

export const MAX_RECIPIENTS = 5;

export type ReminderSound =
  | "default"
  | "chime"
  | "bell"
  | "gentle"
  | "alarm"
  | "classic";

/** WhatsApp app package identifier */
export type WhatsAppPackage = "com.whatsapp" | "com.whatsapp.w4b";

export const WA_PACKAGE_LABELS: Record<WhatsAppPackage, string> = {
  "com.whatsapp": "واتساب",
  "com.whatsapp.w4b": "واتساب للأعمال",
};

export interface ScheduleItem {
  id: string;
  type: ScheduleType;
  title: string;
  recipient: string;
  recipientName?: string;
  message?: string;
  subject?: string;
  scheduledAt: string;
  repeat: RepeatMode;
  status: ScheduleStatus;
  createdAt: string;
  notificationId?: string;

  // WhatsApp & SMS extras
  whatsappTarget?: WhatsappTarget;
  recipients?: Recipient[];
  groupLink?: string;
  attachment?: Attachment;

  /** Which WhatsApp app to use for sending (default: com.whatsapp) */
  waAccountPackage?: WhatsAppPackage;

  // Reminder extras
  sound?: ReminderSound;
}

export const TYPE_LABELS_AR: Record<ScheduleType, string> = {
  whatsapp: "واتساب",
  sms: "رسالة SMS",
  call: "مكالمة",
  email: "بريد إلكتروني",
  reminder: "تذكير",
};

export const REPEAT_LABELS_AR: Record<RepeatMode, string> = {
  none: "بدون تكرار",
  daily: "يوميًا",
  weekly: "أسبوعيًا",
  monthly: "شهريًا",
};

export const WHATSAPP_TARGET_LABELS_AR: Record<WhatsappTarget, string> = {
  contact: "جهة واحدة",
  multi: "عدة جهات",
  group: "جروب",
};

export const SOUND_LABELS_AR: Record<ReminderSound, string> = {
  default: "افتراضي النظام",
  chime: "رنّة لطيفة",
  bell: "جرس",
  gentle: "هادئ",
  alarm: "منبه",
  classic: "كلاسيكي",
};

export const SOUND_FILES: Record<Exclude<ReminderSound, "default">, string> = {
  chime: "chime.wav",
  bell: "bell.wav",
  gentle: "gentle.wav",
  alarm: "alarm.wav",
  classic: "classic.wav",
};
