import * as Linking from "expo-linking";
import { Alert, Platform } from "react-native";

import { ScheduleItem } from "./types";

function cleanPhone(raw: string): string {
  return raw.replace(/[^+\d]/g, "");
}

async function tryOpen(url: string): Promise<boolean> {
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported && Platform.OS !== "web") {
      await Linking.openURL(url);
      return true;
    }
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function executeAction(item: ScheduleItem): Promise<void> {
  switch (item.type) {
    case "whatsapp": {
      const phone = cleanPhone(item.recipient).replace(/^\+/, "");
      const text = encodeURIComponent(item.message ?? "");
      const url = `whatsapp://send?phone=${phone}&text=${text}`;
      const ok = await tryOpen(url);
      if (!ok) {
        const web = `https://wa.me/${phone}?text=${text}`;
        await tryOpen(web);
      }
      return;
    }
    case "sms": {
      const phone = cleanPhone(item.recipient);
      const sep = Platform.OS === "ios" ? "&" : "?";
      const body = encodeURIComponent(item.message ?? "");
      const url = `sms:${phone}${sep}body=${body}`;
      await tryOpen(url);
      return;
    }
    case "call": {
      const phone = cleanPhone(item.recipient);
      await tryOpen(`tel:${phone}`);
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
