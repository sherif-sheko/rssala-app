import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import * as Sharing from "expo-sharing";
import { Alert, Platform, Share } from "react-native";

import { Recipient, ScheduleItem } from "./types";

function cleanPhone(raw: string): string {
  return raw.replace(/[^+\d]/g, "");
}

/**
 * Normalise a phone number to E.164 digits (no + prefix) for wa.me URLs.
 * Handles:
 *   +201XXXXXXXX  → 201XXXXXXXX
 *   00201XXXXXXX  → 201XXXXXXXX
 *   01XXXXXXXXX   → 201XXXXXXXX  (Egyptian local → E.164 best-effort)
 *   1XXXXXXXXXX   → 11-digit US  → kept as-is (already E.164 without +)
 */
function normalizePhoneForWa(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  // Already E.164 with +
  if (digits.startsWith("+")) return digits.slice(1);
  // 00 international prefix
  if (digits.startsWith("00")) return digits.slice(2);
  // Egyptian local: 01XXXXXXXXX (11 digits)
  if (/^01\d{9}$/.test(digits)) return `20${digits.slice(1)}`;
  return digits;
}

async function tryOpen(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

async function openWhatsappContact(
  phoneRaw: string,
  text: string,
): Promise<boolean> {
  const phone = normalizePhoneForWa(phoneRaw);
  const enc = encodeURIComponent(text);
  const native = phone
    ? `whatsapp://send?phone=${phone}&text=${enc}`
    : `whatsapp://send?text=${enc}`;
  const ok = await tryOpen(native);
  if (ok) return true;
  const web = phone
    ? `https://wa.me/${phone}?text=${enc}`
    : `https://api.whatsapp.com/send?text=${enc}`;
  return tryOpen(web);
}

async function copyToClipboard(text: string): Promise<void> {
  if (!text) return;
  try {
    await Clipboard.setStringAsync(text);
  } catch {
    // ignore
  }
}

async function shareAttachment(
  uri: string,
  mimeType?: string,
): Promise<boolean> {
  try {
    if (Platform.OS === "web") return false;
    const can = await Sharing.isAvailableAsync();
    if (!can) return false;
    await Sharing.shareAsync(uri, {
      mimeType,
      dialogTitle: "اختر واتساب لإرسال المرفق",
      UTI: mimeType?.startsWith("image/") ? "public.image" : "public.audio",
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve the list of WhatsApp/SMS recipients for execution.
 * Falls back to the legacy single recipient when no array provided.
 */
export function getRecipients(item: ScheduleItem): Recipient[] {
  if (item.recipients && item.recipients.length > 0) return item.recipients;
  if (item.recipient) {
    return [{ phone: item.recipient, name: item.recipientName }];
  }
  return [];
}

/**
 * Broadcast a single WhatsApp message/attachment to multiple contacts.
 *
 * WhatsApp does not allow third-party apps to auto-send messages or to
 * pre-select recipients programmatically. The closest legitimate flow is the
 * native OS share sheet: when the user picks WhatsApp, WhatsApp shows its own
 * contact picker which allows multi-selecting up to ~5 contacts and sending
 * the same message/attachment to all of them with one tap.
 *
 * - For text-only: uses RN's Share.share({ message })
 * - With image/audio: copies caption to clipboard, then shareAsync(file)
 */
export async function broadcastWhatsapp(
  message: string,
  attachmentUri?: string,
  attachmentMime?: string,
): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (attachmentUri) {
    await copyToClipboard(message);
    return shareAttachment(attachmentUri, attachmentMime);
  }
  try {
    const result = await Share.share(
      { message },
      {
        dialogTitle: "اختر واتساب لإرسال الرسالة لعدة جهات",
        subject: message.slice(0, 60),
      },
    );
    return result.action !== Share.dismissedAction;
  } catch {
    return false;
  }
}

/**
 * Send to a single WhatsApp recipient (used for queue UI).
 */
export async function sendWhatsappToOne(
  recipient: Recipient,
  message: string,
  attachmentUri?: string,
  attachmentMime?: string,
): Promise<void> {
  if (attachmentUri) {
    await copyToClipboard(message);
    const shared = await shareAttachment(attachmentUri, attachmentMime);
    if (!shared) {
      await openWhatsappContact(recipient.phone, message);
    }
    return;
  }
  await openWhatsappContact(recipient.phone, message);
}

/**
 * Send via SMS to a single recipient.
 */
export async function sendSmsToOne(
  recipient: Recipient,
  message: string,
): Promise<void> {
  const phone = normalizePhoneForWa(recipient.phone);
  const sep = Platform.OS === "ios" ? "&" : "?";
  const body = encodeURIComponent(message);
  await tryOpen(`sms:${phone}${sep}body=${body}`);
}

/**
 * Open a WhatsApp group via invite link, copying message to clipboard.
 */
export async function openWhatsappGroup(
  groupLink: string,
  message: string,
  attachmentUri?: string,
  attachmentMime?: string,
): Promise<boolean> {
  await copyToClipboard(message);
  if (attachmentUri) {
    await shareAttachment(attachmentUri, attachmentMime);
    return true;
  }
  const link = groupLink.trim();
  if (!link) return false;
  const ok = await tryOpen(link);
  return ok;
}

/**
 * Single-shot execute (used for non-multi types: call, email, reminder,
 * single whatsapp/sms, and group).
 */
export async function executeAction(item: ScheduleItem): Promise<void> {
  switch (item.type) {
    case "whatsapp": {
      const message = item.message ?? "";
      if (item.whatsappTarget === "group" && item.groupLink) {
        const ok = await openWhatsappGroup(
          item.groupLink,
          message,
          item.attachment?.uri,
          item.attachment?.mimeType,
        );
        if (!ok) {
          Alert.alert(
            "تعذر فتح الجروب",
            "تأكد من رابط الدعوة الخاص بالجروب.",
          );
        }
        return;
      }
      const list = getRecipients(item);
      if (list.length === 0) return;
      await sendWhatsappToOne(
        list[0],
        message,
        item.attachment?.uri,
        item.attachment?.mimeType,
      );
      return;
    }
    case "sms": {
      const list = getRecipients(item);
      if (list.length === 0) return;
      await sendSmsToOne(list[0], item.message ?? "");
      return;
    }
    case "call": {
      const phone = normalizePhoneForWa(item.recipient);
      await tryOpen(`tel:+${phone}`);
      return;
    }
    case "email": {
      const subject = encodeURIComponent(item.subject ?? item.title ?? "");
      const body = encodeURIComponent(item.message ?? "");
      const url = `mailto:${item.recipient}?subject=${subject}&body=${body}`;
      await tryOpen(url);
      return;
    }
    case "reminder":
    default: {
      Alert.alert(item.title || "تذكير", item.message ?? "حان وقت التذكير");
      return;
    }
  }
}

export function isMultiSendType(item: ScheduleItem): boolean {
  if (item.type !== "whatsapp" && item.type !== "sms") return false;
  if (item.whatsappTarget === "group") return false;
  return getRecipients(item).length > 1;
}
