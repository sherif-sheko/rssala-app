import { Linking, NativeModules, Platform } from "react-native";

import { WhatsAppPackage } from "@/lib/types";

const { WaAutoSender } = NativeModules;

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
    return WaAutoSender?.isAccessibilityEnabled() ?? false;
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
/** Returns the last native crash info (for debugging). Null if no crash. */
export function getLastCrash(): string | null {
  if (Platform.OS !== "android") return null;
  try {
    return (WaAutoSender?.getLastCrash() as string | null) ?? null;
  } catch {
    return null;
  }
}

/** Clears the saved crash info. */
export function clearLastCrash(): void {
  if (Platform.OS !== "android") return;
  try {
    WaAutoSender?.clearLastCrash();
  } catch {
    // ignore
  }
}

export function getInstalledWhatsAppApps(): WhatsAppPackage[] {
  if (Platform.OS !== "android") {
    return ["com.whatsapp", "com.whatsapp.w4b"];
  }
  try {
    const result: string[] = WaAutoSender?.getInstalledWhatsAppApps?.() ?? [];
    if (result.length > 0) return result as WhatsAppPackage[];
  } catch {
    // fall through
  }
  return ["com.whatsapp", "com.whatsapp.w4b"];
}
