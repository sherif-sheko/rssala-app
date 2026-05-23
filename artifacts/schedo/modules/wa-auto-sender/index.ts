import { Linking, Platform } from "react-native";
import { requireNativeModule } from "expo-modules-core";

import { WhatsAppPackage } from "@/lib/types";

let WaAutoSender: Record<string, (...args: unknown[]) => unknown> | null = null;
try {
  WaAutoSender = requireNativeModule("WaAutoSender");
} catch {
  // Native module not available (e.g. Expo Go)
}

export interface ScheduleWaParams {
  id: string;
  phone: string;
  message: string;
  scheduledAt: number; // unix ms
  waPackage?: WhatsAppPackage;
}

/** Schedule a WhatsApp auto-send job (Android only). */
export function scheduleWaSend(params: ScheduleWaParams): void {
  if (Platform.OS !== "android") return;
  try {
    WaAutoSender?.schedule(
      params.id,
      params.phone,
      params.message,
      params.scheduledAt,
      params.waPackage ?? "com.whatsapp",
    );
  } catch {
    // ignore
  }
}

/** Cancel a previously scheduled job. */
export function cancelWaSend(id: string): void {
  if (Platform.OS !== "android") return;
  try {
    WaAutoSender?.cancel(id);
  } catch {
    // ignore
  }
}

/** Returns true if the Accessibility Service is enabled by the user. */
export function isAccessibilityServiceEnabled(): boolean {
  if (Platform.OS !== "android") return false;
  try {
    return (WaAutoSender?.isAccessibilityEnabled() as boolean) ?? false;
  } catch {
    return false;
  }
}

/** Opens Android Accessibility Settings so the user can enable the service. */
export function openAccessibilitySettings(): void {
  if (Platform.OS !== "android") return;
  try {
    if (typeof WaAutoSender?.openAccessibilitySettings === "function") {
      WaAutoSender.openAccessibilitySettings();
    } else {
      Linking.sendIntent("android.settings.ACCESSIBILITY_SETTINGS").catch(() => {
        Linking.openSettings();
      });
    }
  } catch {
    Linking.sendIntent("android.settings.ACCESSIBILITY_SETTINGS").catch(() => {
      Linking.openSettings();
    });
  }
}

/**
 * Returns which WhatsApp packages are actually installed on the device.
 * Falls back to both options on non-Android or if native module unavailable.
 */
export function getInstalledWhatsAppApps(): WhatsAppPackage[] {
  if (Platform.OS !== "android") {
    return ["com.whatsapp", "com.whatsapp.w4b"];
  }
  try {
    const result = (WaAutoSender?.getInstalledWhatsAppApps?.() as string[]) ?? [];
    if (result.length > 0) return result as WhatsAppPackage[];
  } catch {
    // fall through
  }
  return ["com.whatsapp", "com.whatsapp.w4b"];
}
