import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { ScheduleItem, TYPE_LABELS_AR } from "./types";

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

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: item.title || TYPE_LABELS_AR[item.type],
        body: buildBody(item),
        data: { itemId: item.id },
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
  const who = item.recipientName || item.recipient;
  return item.message
    ? `إلى ${who}: ${item.message.slice(0, 80)}`
    : `إلى ${who}`;
}
