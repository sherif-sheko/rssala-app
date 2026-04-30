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
import { REPEAT_LABELS_AR, ScheduleItem, ScheduleStatus } from "@/lib/types";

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
          borderColor:
            item.status === "failed"
              ? colors.destructive
              : item.status === "done"
                ? colors.border
                : colors.border,
          opacity: pressed ? 0.7 : item.status === "done" ? 0.65 : 1,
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
        <StatusBadge status={item.status} />
      </View>
    </Pressable>
  );
}

function StatusBadge({ status }: { status: ScheduleStatus }) {
  const colors = useColors();
  if (status === "pending") return null;
  const cfg = {
    done: {
      icon: "check" as const,
      bg: "#22c55e22",
      color: "#16a34a",
    },
    failed: {
      icon: "x" as const,
      bg: colors.destructive + "22",
      color: colors.destructive,
    },
    skipped: {
      icon: "minus" as const,
      bg: colors.muted,
      color: colors.mutedForeground,
    },
  }[status] ?? null;
  if (!cfg) return null;
  return (
    <View style={[badgeStyles.wrap, { backgroundColor: cfg.bg }]}>
      <Feather name={cfg.icon} size={11} color={cfg.color} />
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  wrap: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});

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
});
