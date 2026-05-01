import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

import {
  cancelWaSend,
  isAccessibilityServiceEnabled,
  openAccessibilitySettings,
  scheduleWaSend,
} from "../modules/wa-auto-sender";

import { ScheduleItem } from "@/lib/types";
import { normalizePhone } from "@/lib/phoneUtils";

export interface WaAutoSetup {
  accessibilityOk: boolean;
  refresh: () => void;
  openSettings: () => void;
}

/** Returns setup status of the auto-send system. */
export function useWaAutoSetup(): WaAutoSetup {
  const [accessibilityOk, setAccessibilityOk] = useState(false);

  const refresh = useCallback(() => {
    if (Platform.OS !== "android") return;
    try {
      setAccessibilityOk(isAccessibilityServiceEnabled());
    } catch {
      setAccessibilityOk(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    // Re-check every time app comes to foreground is handled by the screen
  }, [refresh]);

  return {
    accessibilityOk,
    refresh,
    openSettings: openAccessibilitySettings,
  };
}

/**
 * Schedule or cancel an auto-send WhatsApp job.
 * Only does anything on Android and for whatsapp items with a future scheduledAt.
 */
export function syncWaAutoSend(item: ScheduleItem, cancel = false): void {
  if (Platform.OS !== "android") return;
  if (item.type !== "whatsapp" && item.type !== "sms") return;

  if (cancel || item.status !== "pending") {
    try {
      cancelWaSend(item.id);
    } catch {
      // ignore
    }
    return;
  }

  const scheduledAt = new Date(item.scheduledAt).getTime();
  if (scheduledAt <= Date.now()) return;

  // Get the primary recipient phone
  const phone = getPrimaryPhone(item);
  if (!phone) return;

  const message = item.message ?? "";

  try {
    scheduleWaSend({
      id: item.id,
      phone: normalizePhone(phone),
      message,
      scheduledAt,
      waPackage: item.waAccountPackage ?? "com.whatsapp",
    });
  } catch {
    // ignore — will fall back to notification
  }
}

function getPrimaryPhone(item: ScheduleItem): string | undefined {
  if (item.recipients && item.recipients.length > 0) {
    return item.recipients[0].phone;
  }
  return item.recipient || undefined;
}
