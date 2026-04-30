import { Feather } from "@expo/vector-icons";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import { Attachment } from "@/lib/types";

interface Props {
  value?: Attachment;
  onChange: (next: Attachment | undefined) => void;
}

export function AttachmentField({ value, onChange }: Props) {
  const colors = useColors();
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      if (recording) {
        recording.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, [recording]);

  const pickImage = async () => {
    if (Platform.OS === "web") {
      Alert.alert("غير متاح", "إضافة الصور تعمل على الموبايل فقط.");
      return;
    }
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("الصلاحيات", "يجب السماح بالوصول إلى الصور.");
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.85,
        allowsEditing: false,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      const persisted = await persistImage(a.uri, a.mimeType);
      onChange({
        uri: persisted.uri,
        kind: "image",
        mimeType: persisted.mimeType,
      });
    } catch {
      Alert.alert("خطأ", "تعذر اختيار الصورة.");
    }
  };

  const takePhoto = async () => {
    if (Platform.OS === "web") {
      Alert.alert("غير متاح", "الكاميرا تعمل على الموبايل فقط.");
      return;
    }
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("الصلاحيات", "يجب السماح بالوصول إلى الكاميرا.");
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.85,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      const persisted = await persistImage(a.uri, a.mimeType);
      onChange({
        uri: persisted.uri,
        kind: "image",
        mimeType: persisted.mimeType,
      });
    } catch {
      Alert.alert("خطأ", "تعذر التقاط الصورة.");
    }
  };

  const startRecording = async () => {
    if (Platform.OS === "web") {
      Alert.alert("غير متاح", "التسجيل يعمل على الموبايل فقط.");
      return;
    }
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("الصلاحيات", "يجب السماح بالميكروفون.");
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );
      await rec.startAsync();
      setRecording(rec);
      setElapsedSec(0);
      tickRef.current = setInterval(() => {
        setElapsedSec((s) => s + 1);
      }, 1000);
    } catch {
      Alert.alert("خطأ", "تعذر بدء التسجيل.");
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    try {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      const status = await recording.getStatusAsync();
      setRecording(null);
      const elapsed = elapsedSec;
      setElapsedSec(0);
      if (!uri) return;
      // Move the recording from temp to a stable persistent location
      const ext = uri.split(".").pop() ?? "m4a";
      const dest = `${FileSystem.documentDirectory}schedo-voice-${Date.now()}.${ext}`;
      try {
        await FileSystem.copyAsync({ from: uri, to: dest });
      } catch {
        // fall back to raw uri
      }
      const finalUri = (await fileExists(dest)) ? dest : uri;
      const durationMs =
        "durationMillis" in status && typeof status.durationMillis === "number"
          ? status.durationMillis
          : elapsed * 1000;
      onChange({
        uri: finalUri,
        kind: "audio",
        mimeType: ext === "m4a" ? "audio/m4a" : "audio/mp4",
        durationMs,
      });
    } catch {
      Alert.alert("خطأ", "تعذر إيقاف التسجيل.");
    }
  };

  const cancelRecording = async () => {
    if (!recording) return;
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    try {
      await recording.stopAndUnloadAsync();
    } catch {
      // ignore
    }
    setRecording(null);
    setElapsedSec(0);
  };

  const remove = () => {
    onChange(undefined);
  };

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: colors.foreground }]}>
        مرفق (اختياري)
      </Text>
      <Text style={[styles.hint, { color: colors.mutedForeground }]}>
        أرفق صورة أو سجل رسالة صوتية. يتم حفظها داخل التطبيق وتظل جاهزة حتى موعد
        الإرسال — وقتها يفتح شيت المشاركة لإرسالها عبر واتساب.
      </Text>

      {value ? (
        <View
          style={[
            styles.preview,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {value.kind === "image" ? (
            <View>
              <Image source={{ uri: value.uri }} style={styles.previewImg} />
              <View
                style={[
                  styles.savedBadge,
                  { backgroundColor: "rgba(0,0,0,0.55)" },
                ]}
              >
                <Feather name="check-circle" size={12} color="#fff" />
                <Text style={styles.savedBadgeText}>محفوظة في التطبيق</Text>
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.audioPreview,
                { backgroundColor: colors.muted },
              ]}
            >
              <Feather name="mic" size={28} color={colors.primary} />
              <Text
                style={[styles.audioText, { color: colors.foreground }]}
              >
                رسالة صوتية
                {value.durationMs
                  ? ` • ${Math.round(value.durationMs / 1000)} ث`
                  : ""}
              </Text>
            </View>
          )}
          <Pressable
            onPress={remove}
            style={[
              styles.removePreview,
              { backgroundColor: colors.destructive },
            ]}
            hitSlop={10}
          >
            <Feather name="x" size={16} color={colors.destructiveForeground} />
          </Pressable>
        </View>
      ) : recording ? (
        <View
          style={[
            styles.recordingBox,
            { backgroundColor: colors.card, borderColor: colors.destructive },
          ]}
        >
          <View style={[styles.recDot, { backgroundColor: colors.destructive }]} />
          <Text style={[styles.recText, { color: colors.foreground }]}>
            جاري التسجيل... {formatTime(elapsedSec)}
          </Text>
          <View style={styles.recButtons}>
            <Pressable
              onPress={cancelRecording}
              style={({ pressed }) => [
                styles.recBtnSmall,
                {
                  backgroundColor: colors.muted,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather name="x" size={18} color={colors.foreground} />
            </Pressable>
            <Pressable
              onPress={stopRecording}
              style={({ pressed }) => [
                styles.recBtnBig,
                {
                  backgroundColor: colors.destructive,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather
                name="square"
                size={20}
                color={colors.destructiveForeground}
              />
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.actionsRow}>
          <ActionBtn
            icon="image"
            label="معرض"
            onPress={pickImage}
          />
          <ActionBtn
            icon="camera"
            label="كاميرا"
            onPress={takePhoto}
          />
          <ActionBtn
            icon="mic"
            label="صوت"
            onPress={startRecording}
            tint
          />
        </View>
      )}
    </View>
  );
}

function ActionBtn({
  icon,
  label,
  onPress,
  tint,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  tint?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionBtn,
        {
          backgroundColor: tint ? colors.primary : colors.card,
          borderColor: tint ? colors.primary : colors.border,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <Feather
        name={icon}
        size={20}
        color={tint ? colors.primaryForeground : colors.foreground}
      />
      <Text
        style={[
          styles.actionLabel,
          {
            color: tint ? colors.primaryForeground : colors.foreground,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

async function fileExists(uri: string): Promise<boolean> {
  try {
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists;
  } catch {
    return false;
  }
}

async function persistImage(
  srcUri: string,
  mimeType?: string | null,
): Promise<{ uri: string; mimeType: string }> {
  const finalMime = mimeType ?? "image/jpeg";
  const ext = mimeTypeToExt(finalMime);
  const dest = `${FileSystem.documentDirectory}schedo-image-${Date.now()}.${ext}`;
  try {
    await FileSystem.copyAsync({ from: srcUri, to: dest });
    if (await fileExists(dest)) {
      return { uri: dest, mimeType: finalMime };
    }
  } catch {
    // fall through to original
  }
  return { uri: srcUri, mimeType: finalMime };
}

function mimeTypeToExt(mime: string): string {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("heic")) return "heic";
  return "jpg";
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60).toString().padStart(2, "0");
  const s = (sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 10,
  },
  label: {
    fontFamily: "Cairo_700Bold",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
    paddingHorizontal: 4,
  },
  hint: {
    fontFamily: "Cairo_500Medium",
    fontSize: 11,
    textAlign: "right",
    writingDirection: "rtl",
    paddingHorizontal: 4,
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: "row-reverse",
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  actionLabel: {
    fontFamily: "Cairo_700Bold",
    fontSize: 13,
    writingDirection: "rtl",
  },
  preview: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  previewImg: {
    width: "100%",
    height: 180,
    resizeMode: "cover",
  },
  audioPreview: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    padding: 18,
  },
  audioText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 15,
    textAlign: "right",
    writingDirection: "rtl",
  },
  removePreview: {
    position: "absolute",
    top: 8,
    left: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  savedBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  savedBadgeText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 10,
    color: "#fff",
    writingDirection: "rtl",
  },
  recordingBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  recDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  recText: {
    flex: 1,
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
  },
  recButtons: {
    flexDirection: "row-reverse",
    gap: 8,
  },
  recBtnSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  recBtnBig: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
