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

  const haptic = () => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const openAndroid = (mode: "date" | "time") => {
    if (Platform.OS !== "android") return;
    if (mode === "date") {
      DateTimePickerAndroid.open({
        value,
        mode: "date",
        is24Hour: false,
        onChange: (event, selectedDate) => {
          if (event.type !== "set" || !selectedDate) return;
          const merged = mergeDatetime(selectedDate, value, "date");
          onChange(merged);
          DateTimePickerAndroid.open({
            value: merged,
            mode: "time",
            is24Hour: false,
            onChange: (timeEvent, selectedTime) => {
              if (timeEvent.type !== "set" || !selectedTime) return;
              onChange(mergeDatetime(merged, selectedTime, "time"));
            },
          });
        },
      });
    } else {
      DateTimePickerAndroid.open({
        value,
        mode: "time",
        is24Hour: false,
        onChange: (event, selectedTime) => {
          if (event.type !== "set" || !selectedTime) return;
          onChange(mergeDatetime(value, selectedTime, "time"));
        },
      });
    }
  };

  const handlePress = (mode: "date" | "time") => {
    haptic();
    if (Platform.OS === "android") {
      openAndroid(mode);
    } else {
      setIosMode(mode);
    }
  };

  const handleInlineChange = (_: unknown, selected?: Date) => {
    if (selected && iosMode) {
      onChange(iosMode === "date"
        ? mergeDatetime(selected, value, "date")
        : mergeDatetime(value, selected, "time"),
      );
    }
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <Pressable
          onPress={() => handlePress("date")}
          style={({ pressed }) => [
            styles.pill,
            {
              backgroundColor: iosMode === "date" ? colors.primary : colors.card,
              borderColor: iosMode === "date" ? colors.primary : colors.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Feather
            name="calendar"
            size={16}
            color={iosMode === "date" ? colors.primaryForeground : colors.primary}
          />
          <Text
            style={[
              styles.pillText,
              {
                color: iosMode === "date"
                  ? colors.primaryForeground
                  : colors.foreground,
              },
            ]}
          >
            {formatFullDate(value)}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => handlePress("time")}
          style={({ pressed }) => [
            styles.pill,
            {
              backgroundColor: iosMode === "time" ? colors.primary : colors.card,
              borderColor: iosMode === "time" ? colors.primary : colors.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Feather
            name="clock"
            size={16}
            color={iosMode === "time" ? colors.primaryForeground : colors.primary}
          />
          <Text
            style={[
              styles.pillText,
              {
                color: iosMode === "time"
                  ? colors.primaryForeground
                  : colors.foreground,
              },
            ]}
          >
            {formatTime(value)}
          </Text>
        </Pressable>
      </View>

      {Platform.OS === "ios" && iosMode ? (
        <View
          style={[
            styles.pickerBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <DateTimePicker
            value={value}
            mode={iosMode}
            display="spinner"
            onChange={handleInlineChange}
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
            styles.pickerBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <DateTimePicker
            value={value}
            mode={iosMode}
            onChange={(_, selected) => {
              if (selected) {
                onChange(
                  iosMode === "date"
                    ? mergeDatetime(selected, value, "date")
                    : mergeDatetime(value, selected, "time"),
                );
              }
              setIosMode(null);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

function mergeDatetime(
  dateSource: Date,
  timeSource: Date,
  what: "date" | "time",
): Date {
  const result = new Date(dateSource);
  if (what === "date") {
    result.setHours(timeSource.getHours(), timeSource.getMinutes(), 0, 0);
  } else {
    const base = new Date(timeSource);
    base.setFullYear(
      dateSource.getFullYear(),
      dateSource.getMonth(),
      dateSource.getDate(),
    );
    return base;
  }
  return result;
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
  pickerBox: {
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
