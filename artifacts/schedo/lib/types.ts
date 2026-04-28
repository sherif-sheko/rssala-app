export type ScheduleType =
  | "whatsapp"
  | "sms"
  | "call"
  | "email"
  | "reminder";

export type RepeatMode = "none" | "daily" | "weekly" | "monthly";

export type ScheduleStatus = "pending" | "done" | "skipped";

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
