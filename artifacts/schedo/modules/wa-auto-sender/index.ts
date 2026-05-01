import { NativeModules, Platform } from "react-native";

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
  WaAutoSender?.schedule(
    params.id,
    params.phone,
    params.message,
    params.scheduledAt,
    params.waPackage ?? "com.whatsapp",
  );
}

/** Cancel a previously scheduled job. */
export function cancelWaSend(id: string): void {
  if (Platform.OS !== "android") return;
  WaAutoSender?.cancel(id);
}

/** Returns true if the Accessibility Service is enabled by the user. */
export function isAccessibilityServiceEnabled(): boolean {
  if (Platform.OS !== "android") return false;
  return WaAutoSender?.isAccessibilityEnabled() ?? false;
}

/** Opens Android Accessibility Settings so the user can enable the service. */
export function openAccessibilitySettings(): void {
  if (Platform.OS !== "android") return;
  WaAutoSender?.openAccessibilitySettings();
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
    const result: string[] = WaAutoSender?.getInstalledWhatsAppApps?.() ?? [];
    if (result.length > 0) return result as WhatsAppPackage[];
  } catch {
    // fall through
  }
  // Fallback: show both options so user can pick
  return ["com.whatsapp", "com.whatsapp.w4b"];
}
