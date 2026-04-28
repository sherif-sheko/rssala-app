import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { REPEAT_LABELS_AR, RepeatMode } from "@/lib/types";

const MODES: RepeatMode[] = ["none", "daily", "weekly", "monthly"];

interface Props {
  value: RepeatMode;
  onChange: (next: RepeatMode) => void;
}

export function RepeatPicker({ value, onChange }: Props) {
  const colors = useColors();

  return (
    <View style={styles.row}>
      {MODES.map((m) => {
        const selected = m === value;
        return (
          <Pressable
            key={m}
            onPress={() => {
              if (Platform.OS !== "web") {
                Haptics.selectionAsync().catch(() => {});
              }
              onChange(m);
            }}
            style={[
              styles.item,
              {
                backgroundColor: selected ? colors.foreground : colors.card,
                borderColor: selected ? colors.foreground : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                {
                  color: selected ? colors.background : colors.foreground,
                },
              ]}
            >
              {REPEAT_LABELS_AR[m]}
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
