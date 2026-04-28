import { Feather } from "@expo/vector-icons";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { formatFullDate, formatTime } from "@/lib/format";

interface Props {
  value: Date;
  onChange: (next: Date) => void;
}

export function DateTimeRow({ value, onChange }: Props) {
  const colors = useColors();
  const [iosMode, setIosMode] = useState<"date" | "time" | null>(null);

  const openAndroid = (mode: "date" | "time") => {
    if (Platform.OS !== "android") return;
    DateTimePickerAndroid.open({
      value,
      mode,
      is24Hour: false,
      onChange: (_, selected) => {
        if (selected) onChange(selected);
      },
    });
  };

  const openIOS = (mode: "date" | "time") => {
    if (Platform.OS !== "ios") return;
    setIosMode(mode);
  };

  const openWeb = (mode: "date" | "time") => {
    setIosMode(mode);
  };

  const handlePress = (mode: "date" | "time") => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
    if (Platform.OS === "android") openAndroid(mode);
    else if (Platform.OS === "ios") openIOS(mode);
    else openWeb(mode);
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <Pressable
          onPress={() => handlePress("date")}
          style={[
            styles.pill,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Feather name="calendar" size={16} color={colors.primary} />
          <Text style={[styles.pillText, { color: colors.foreground }]}>
            {formatFullDate(value)}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => handlePress("time")}
          style={[
            styles.pill,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Feather name="clock" size={16} color={colors.primary} />
          <Text style={[styles.pillText, { color: colors.foreground }]}>
            {formatTime(value)}
          </Text>
        </Pressable>
      </View>

      {Platform.OS === "ios" && iosMode ? (
        <View
          style={[
            styles.iosPicker,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <DateTimePicker
            value={value}
            mode={iosMode}
            display="spinner"
            onChange={(_, selected) => {
              if (selected) onChange(selected);
            }}
            locale="ar"
            themeVariant="light"
          />
          <Pressable
            onPress={() => setIosMode(null)}
            style={[styles.doneBtn, { backgroundColor: colors.foreground }]}
          >
            <Text style={[styles.doneText, { color: colors.background }]}>
              تم
            </Text>
          </Pressable>
        </View>
      ) : null}

      {Platform.OS === "web" && iosMode ? (
        <View
          style={[
            styles.iosPicker,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <DateTimePicker
            value={value}
            mode={iosMode}
            onChange={(_, selected) => {
              if (selected) onChange(selected);
              setIosMode(null);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
  },
  row: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  pill: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
  },
  pillText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
  },
  iosPicker: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    alignItems: "center",
  },
  doneBtn: {
    alignSelf: "stretch",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  doneText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 15,
  },
});
