import { Feather, FontAwesome5, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { typeColors } from "@/constants/colors";
import { useColors } from "@/hooks/useColors";
import { ScheduleType, TYPE_LABELS_AR } from "@/lib/types";

interface Props {
  value: ScheduleType;
  onChange: (next: ScheduleType) => void;
}

const TYPES: ScheduleType[] = ["whatsapp", "sms", "call", "email", "reminder"];

function iconFor(type: ScheduleType, color: string, size: number) {
  if (type === "whatsapp")
    return <FontAwesome5 name="whatsapp" size={size} color={color} />;
  if (type === "sms")
    return <Ionicons name="chatbubble" size={size} color={color} />;
  if (type === "call") return <Ionicons name="call" size={size} color={color} />;
  if (type === "email")
    return <Ionicons name="mail" size={size} color={color} />;
  return <Feather name="bell" size={size} color={color} />;
}

export function TypePicker({ value, onChange }: Props) {
  const colors = useColors();

  return (
    <View style={styles.row}>
      {TYPES.map((t) => {
        const selected = t === value;
        const tint = typeColors[t];
        return (
          <Pressable
            key={t}
            onPress={() => {
              if (Platform.OS !== "web") {
                Haptics.selectionAsync().catch(() => {});
              }
              onChange(t);
            }}
            style={[
              styles.item,
              {
                backgroundColor: selected ? tint : colors.card,
                borderColor: selected ? tint : colors.border,
              },
            ]}
          >
            {iconFor(t, selected ? "#FFFFFF" : tint, 20)}
            <Text
              style={[
                styles.label,
                { color: selected ? "#FFFFFF" : colors.foreground },
              ]}
            >
              {TYPE_LABELS_AR[t]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 8,
  },
  item: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  label: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 13,
  },
});
