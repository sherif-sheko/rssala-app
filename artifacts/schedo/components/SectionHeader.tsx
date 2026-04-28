import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

interface Props {
  title: string;
  count?: number;
}

export function SectionHeader({ title, count }: Props) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
      {typeof count === "number" ? (
        <View style={[styles.badge, { backgroundColor: colors.muted }]}>
          <Text style={[styles.count, { color: colors.mutedForeground }]}>
            {count}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 4,
    paddingTop: 22,
    paddingBottom: 10,
  },
  title: {
    fontFamily: "Cairo_700Bold",
    fontSize: 15,
    textAlign: "right",
    writingDirection: "rtl",
  },
  badge: {
    paddingHorizontal: 8,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  count: {
    fontFamily: "Cairo_700Bold",
    fontSize: 11,
  },
});
