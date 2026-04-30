import { Feather } from "@expo/vector-icons";
import { Audio } from "expo-av";
import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { ReminderSound, SOUND_LABELS_AR } from "@/lib/types";

const ORDER: ReminderSound[] = [
  "default",
  "chime",
  "bell",
  "gentle",
  "alarm",
  "classic",
];

// Static requires so Metro bundles them.
const SOUND_ASSETS: Record<Exclude<ReminderSound, "default">, number> = {
  chime: require("../assets/sounds/chime.wav"),
  bell: require("../assets/sounds/bell.wav"),
  gentle: require("../assets/sounds/gentle.wav"),
  alarm: require("../assets/sounds/alarm.wav"),
  classic: require("../assets/sounds/classic.wav"),
};

interface Props {
  value: ReminderSound;
  onChange: (next: ReminderSound) => void;
}

export function SoundPicker({ value, onChange }: Props) {
  const colors = useColors();
  const [playing, setPlaying] = useState<ReminderSound | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  const preview = async (s: ReminderSound) => {
    if (Platform.OS === "web") return;
    if (s === "default") return;
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
      const moduleId = SOUND_ASSETS[s];
      const { sound } = await Audio.Sound.createAsync(moduleId, {
        shouldPlay: true,
      });
      soundRef.current = sound;
      setPlaying(s);
      sound.setOnPlaybackStatusUpdate((status) => {
        if ("didJustFinish" in status && status.didJustFinish) {
          setPlaying(null);
          sound.unloadAsync().catch(() => {});
          if (soundRef.current === sound) soundRef.current = null;
        }
      });
    } catch {
      setPlaying(null);
    }
  };

  return (
    <View style={styles.list}>
      {ORDER.map((s) => {
        const active = value === s;
        const isPlaying = playing === s;
        return (
          <Pressable
            key={s}
            onPress={() => onChange(s)}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: active ? colors.primary : colors.card,
                borderColor: active ? colors.primary : colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Feather
              name={active ? "check-circle" : "circle"}
              size={20}
              color={active ? colors.primaryForeground : colors.mutedForeground}
            />
            <Text
              style={[
                styles.label,
                {
                  color: active ? colors.primaryForeground : colors.foreground,
                  flex: 1,
                },
              ]}
            >
              {SOUND_LABELS_AR[s]}
            </Text>
            {s !== "default" ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  preview(s);
                }}
                hitSlop={8}
                style={[
                  styles.playBtn,
                  {
                    backgroundColor: active
                      ? colors.primaryForeground
                      : colors.muted,
                  },
                ]}
              >
                <Feather
                  name={isPlaying ? "volume-2" : "play"}
                  size={14}
                  color={active ? colors.primary : colors.foreground}
                />
              </Pressable>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  label: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
  },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});
