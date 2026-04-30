import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { TypeIcon } from "@/components/TypeIcon";
import { useColors } from "@/hooks/useColors";
import { formatTime } from "@/lib/format";
import { REPEAT_LABELS_AR, ScheduleItem } from "@/lib/types";

interface Props {
  item: ScheduleItem;
  onLongPress?: () => void;
}

export function ScheduleCard({ item, onLongPress }: Props) {
  const colors = useColors();
  const router = useRouter();
  const date = new Date(item.scheduledAt);
  const isPast = date.getTime() < Date.now();

  const recipientCount = item.recipients?.length ?? 0;
  const isGroup = item.whatsappTarget === "group";

  let subtitle: string;
  if (item.type === "reminder") {
    subtitle = item.message || "تذكير";
  } else if (isGroup) {
    subtitle = "جروب واتساب";
  } else if (recipientCount > 1) {
    subtitle = `${recipientCount} جهات اتصال`;
  } else {
    subtitle = item.recipientName || item.recipient;
  }

  return (
    <Pressable
      onPress={() => {
        if (Platform.OS !== "web") {
          Haptics.selectionAsync().catch(() => {});
        }
        router.push(`/edit/${item.id}`);
      }}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.7 : item.status === "done" ? 0.55 : 1,
        },
      ]}
    >
      <TypeIcon type={item.type} size={48} />
      <View style={styles.body}>
        <Text
          style={[styles.title, { color: colors.foreground }]}
          numberOfLines={1}
        >
          {item.title}
        </Text>
        <Text
          style={[styles.subtitle, { color: colors.mutedForeground }]}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
        {item.message && item.type !== "reminder" ? (
          <Text
            style={[styles.message, { color: colors.mutedForeground }]}
            numberOfLines={1}
          >
            {item.message}
          </Text>
        ) : null}
      </View>
      <View style={styles.right}>
        <Text
          style={[
            styles.time,
            { color: isPast ? colors.mutedForeground : colors.foreground },
          ]}
        >
          {formatTime(date)}
        </Text>
        <View style={styles.badgeRow}>
          {item.attachment?.kind === "image" ? (
            <Feather name="image" size={11} color={colors.mutedForeground} />
          ) : null}
          {item.attachment?.kind === "audio" ? (
            <Feather name="mic" size={11} color={colors.mutedForeground} />
          ) : null}
          {recipientCount > 1 ? (
            <View style={styles.countPill}>
              <Feather
                name="users"
                size={10}
                color={colors.mutedForeground}
              />
              <Text
                style={[styles.countText, { color: colors.mutedForeground }]}
              >
                {recipientCount}
              </Text>
            </View>
          ) : null}
        </View>
        {item.repeat !== "none" ? (
          <View style={styles.repeatRow}>
            <Feather name="repeat" size={11} color={colors.mutedForeground} />
            <Text style={[styles.repeat, { color: colors.mutedForeground }]}>
              {REPEAT_LABELS_AR[item.repeat]}
            </Text>
          </View>
        ) : null}
        {item.status === "done" ? (
          <View
            style={[styles.doneBadge, { backgroundColor: colors.muted }]}
          >
            <Feather name="check" size={11} color={colors.mutedForeground} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  body: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
    textAlign: "right",
    writingDirection: "rtl",
  },
  subtitle: {
    fontFamily: "Cairo_500Medium",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
  },
  message: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    textAlign: "right",
    writingDirection: "rtl",
  },
  right: {
    alignItems: "flex-start",
    gap: 4,
    minWidth: 64,
  },
  time: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    textAlign: "left",
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  countPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  countText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 10,
  },
  repeatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  repeat: {
    fontFamily: "Cairo_500Medium",
    fontSize: 11,
  },
  doneBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
});
