import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { WhatsappTarget, WHATSAPP_TARGET_LABELS_AR } from "@/lib/types";

interface Props {
  value: WhatsappTarget;
  onChange: (next: WhatsappTarget) => void;
}

const ICONS: Record<WhatsappTarget, keyof typeof Feather.glyphMap> = {
  contact: "user",
  multi: "users",
  group: "message-circle",
};

const ORDER: WhatsappTarget[] = ["contact", "multi", "group"];

export function WhatsappTargetPicker({ value, onChange }: Props) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {ORDER.map((opt) => {
        const active = opt === value;
        return (
          <Pressable
            key={opt}
            onPress={() => onChange(opt)}
            style={({ pressed }) => [
              styles.btn,
              {
                backgroundColor: active ? colors.primary : colors.card,
                borderColor: active ? colors.primary : colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Feather
              name={ICONS[opt]}
              size={18}
              color={active ? colors.primaryForeground : colors.foreground}
            />
            <Text
              style={[
                styles.label,
                {
                  color: active ? colors.primaryForeground : colors.foreground,
                },
              ]}
            >
              {WHATSAPP_TARGET_LABELS_AR[opt]}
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
    gap: 8,
  },
  btn: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  label: {
    fontFamily: "Cairo_700Bold",
    fontSize: 12,
    textAlign: "center",
    writingDirection: "rtl",
  },
});
