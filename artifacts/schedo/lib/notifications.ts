import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { ScheduleItem, SOUND_FILES, TYPE_LABELS_AR } from "./types";

let configured = false;

export async function configureNotifications(): Promise<void> {
  if (configured) return;
  configured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Schedo",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#5B4FE9",
      });
      // Per-sound channels so Android plays the right sound.
      for (const [key, file] of Object.entries(SOUND_FILES)) {
        await Notifications.setNotificationChannelAsync(`sound-${key}`, {
          name: `Schedo • ${key}`,
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#5B4FE9",
          sound: file,
        });
      }
    } catch {
      // ignore
    }
  }
}

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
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

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: item.title || TYPE_LABELS_AR[item.type],
        body: buildBody(item),
        data: { itemId: item.id },
        sound: soundParam,
        ...(Platform.OS === "android" ? { channelId } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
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
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // ignore
  }
}

function buildBody(item: ScheduleItem): string {
  if (item.type === "call") {
    return item.recipientName
      ? `اتصل بـ ${item.recipientName}`
      : `اتصل بـ ${item.recipient}`;
  }
  if (item.type === "reminder") {
    return item.message ?? "حان وقت التذكير";
  }
  if (item.recipients && item.recipients.length > 1) {
    const count = item.recipients.length;
    return item.message
      ? `إلى ${count} جهات: ${item.message.slice(0, 60)}`
      : `إلى ${count} جهات اتصال`;
  }
  if (item.whatsappTarget === "group") {
    return item.message
      ? `جروب: ${item.message.slice(0, 80)}`
      : "إرسال إلى جروب واتساب";
  }
  const who = item.recipientName || item.recipient;
  return item.message
    ? `إلى ${who}: ${item.message.slice(0, 80)}`
    : `إلى ${who}`;
}
