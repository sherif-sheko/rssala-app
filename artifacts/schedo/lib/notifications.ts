import { Platform } from "react-native";

import { ScheduleItem, SOUND_FILES, TYPE_LABELS_AR } from "./types";

// Lazy-load expo-notifications. The module calls console.error() at init time
// in Expo Go (SDK 53+) about push notifications being unsupported. We suppress
// that specific message because we only use local (scheduled) notifications.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _N: any = null;
async function getN() {
  if (!_N) {
    const origError = console.error.bind(console);
    // Temporarily suppress the Expo Go push-notification warning
    console.error = (...args: unknown[]) => {
      const msg = typeof args[0] === "string" ? args[0] : "";
      if (msg.includes("expo-notifications") && msg.includes("Expo Go")) {
        return;
      }
      origError(...args);
    };
    try {
      _N = await import("expo-notifications");
    } finally {
      console.error = origError;
    }
  }
  return _N;
}

let configured = false;

export async function configureNotifications(): Promise<void> {
  if (configured) return;
  configured = true;
  if (Platform.OS === "web") return;

  try {
    const N = await getN();
    N.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    if (Platform.OS === "android") {
      await N.setNotificationChannelAsync("default", {
        name: "Schedo",
        importance: N.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#5B4FE9",
      });
      for (const [key, file] of Object.entries(SOUND_FILES)) {
        await N.setNotificationChannelAsync(`sound-${key}`, {
          name: `Schedo • ${key}`,
          importance: N.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#5B4FE9",
          sound: file,
        });
      }
    }
  } catch {
    // ignore — expo-notifications may be limited in some environments
  }
}

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const N = await getN();
    const settings = await N.getPermissionsAsync();
    if (settings.granted) return true;
    const req = await N.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

export async function scheduleForItem(
  item: ScheduleItem,
): Promise<string | undefined> {
  if (Platform.OS === "web") return undefined;
  const date = new Date(item.scheduledAt);
  if (date.getTime() <= Date.now()) return undefined;

  try {
    await configureNotifications();
    const ok = await ensurePermission();
    if (!ok) return undefined;

    const N = await getN();

    const soundKey =
      item.type === "reminder" && item.sound && item.sound !== "default"
        ? item.sound
        : undefined;

    const soundParam = soundKey
      ? Platform.OS === "ios"
        ? SOUND_FILES[soundKey]
        : true
      : "default";

    const channelId = soundKey ? `sound-${soundKey}` : "default";

    const id = await N.scheduleNotificationAsync({
      content: {
        title: item.title || TYPE_LABELS_AR[item.type],
        body: buildBody(item),
        data: { itemId: item.id },
        sound: soundParam,
        ...(Platform.OS === "android" ? { channelId } : {}),
      },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DATE,
        date,
      },
    });
    return id;
  } catch {
    return undefined;
  }
}

export async function cancelNotification(id?: string): Promise<void> {
  if (!id || Platform.OS === "web") return;
  try {
    const N = await getN();
    await N.cancelScheduledNotificationAsync(id);
  } catch {
    // ignore
  }
}

function buildBody(item: ScheduleItem): string {
  if (item.type === "call") {
    const who = item.recipientName || item.recipient;
    return `اضغط للاتصال بـ ${who}`;
  }
  if (item.type === "reminder") {
    return item.message ?? "حان وقت التذكير";
  }
  if (item.recipients && item.recipients.length > 1) {
    const count = item.recipients.length;
    return item.message
      ? `اضغط لإرسال رسالتك لـ ${count} جهات اتصال`
      : `اضغط لإرسال إلى ${count} جهات اتصال`;
  }
  if (item.whatsappTarget === "group") {
    return "اضغط لإرسال الرسالة إلى الجروب";
  }
  const who = item.recipientName || item.recipient;
  return `اضغط لإرسال رسالتك إلى ${who}`;
}
