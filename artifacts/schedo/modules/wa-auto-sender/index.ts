import { NativeModules, Platform } from "react-native";

const { WaAutoSender } = NativeModules;

export interface ScheduleWaParams {
  id: string;
  phone: string;
  message: string;
  scheduledAt: number; // unix ms
}

/** Schedule a WhatsApp auto-send job (Android only). */
export function scheduleWaSend(params: ScheduleWaParams): void {
  if (Platform.OS !== "android") return;
  WaAutoSender?.schedule(
    params.id,
    params.phone,
    params.message,
    params.scheduledAt,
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
