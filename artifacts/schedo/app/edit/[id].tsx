import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrimaryButton } from "@/components/PrimaryButton";
import { ScheduleForm } from "@/components/ScheduleForm";
import { SendQueue } from "@/components/SendQueue";
import { TypeIcon } from "@/components/TypeIcon";
import { useColors } from "@/hooks/useColors";
import { useUpdateStatus } from "@/hooks/useSchedules";
import {
  executeAction,
  getRecipients,
  isMultiSendType,
} from "@/lib/actions";
import { formatFullDate, formatRelative, formatTime } from "@/lib/format";
import { getItem } from "@/lib/storage";
import {
  ScheduleItem,
  SOUND_LABELS_AR,
  TYPE_LABELS_AR,
  WHATSAPP_TARGET_LABELS_AR,
} from "@/lib/types";

export default function EditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [item, setItem] = useState<ScheduleItem | null | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [sendQueueOpen, setSendQueueOpen] = useState(false);
  const updateStatus = useUpdateStatus();

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!id) return;
      const found = await getItem(id);
      if (alive) setItem(found ?? null);
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  const handleSendNow = useCallback(async () => {
    if (!item) return;
    if (isMultiSendType(item)) {
      setSendQueueOpen(true);
      return;
    }
    await executeAction(item);
    updateStatus.mutate({ id: item.id, status: "done" });
  }, [item, updateStatus]);

  if (item === undefined) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (item === null) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFound, { color: colors.mutedForeground }]}>
          العنصر غير موجود
        </Text>
        <PrimaryButton
          label="رجوع"
          icon="arrow-right"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  if (editing) {
    return <ScheduleForm initial={item} onClose={() => router.back()} />;
  }

  if (sendQueueOpen) {
    return (
      <SendQueue
        item={item}
        onClose={() => setSendQueueOpen(false)}
        onAllSent={() => {
          updateStatus.mutate({ id: item.id, status: "done" });
          setSendQueueOpen(false);
        }}
      />
    );
  }

  const date = new Date(item.scheduledAt);
  const isPast = date.getTime() < Date.now();
  const recipients = getRecipients(item);
  const showRecipients =
    (item.type === "whatsapp" || item.type === "sms") &&
    item.whatsappTarget !== "group";

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBar,
          { borderBottomColor: colors.border, paddingTop: 8 },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={[
            styles.iconBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Feather name="chevron-right" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.foreground }]}>
          التفاصيل
        </Text>
        <Pressable
          onPress={() => setEditing(true)}
          hitSlop={12}
          style={[
            styles.iconBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Feather name="edit-2" size={18} color={colors.foreground} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 22,
          paddingBottom: insets.bottom + 32,
          gap: 22,
        }}
      >
        <View style={styles.heroRow}>
          <TypeIcon type={item.type} size={64} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.typeLabel, { color: colors.mutedForeground }]}>
              {TYPE_LABELS_AR[item.type]}
              {item.type === "whatsapp" && item.whatsappTarget
                ? ` • ${WHATSAPP_TARGET_LABELS_AR[item.whatsappTarget]}`
                : ""}
            </Text>
            <Text style={[styles.title, { color: colors.foreground }]}>
              {item.title}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.timeCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.timeBig, { color: colors.foreground }]}>
            {formatTime(date)}
          </Text>
          <Text style={[styles.timeFull, { color: colors.mutedForeground }]}>
            {formatFullDate(date)}
          </Text>
          <View
            style={[
              styles.relPill,
              {
                backgroundColor: isPast ? colors.muted : colors.primary,
              },
            ]}
          >
            <Text
              style={[
                styles.relText,
                {
                  color: isPast
                    ? colors.mutedForeground
                    : colors.primaryForeground,
                },
              ]}
            >
              {formatRelative(date)}
            </Text>
          </View>
        </View>

        {showRecipients && recipients.length > 0 ? (
          <View
            style={[
              detailStyles.row,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[detailStyles.label, { color: colors.mutedForeground }]}>
              {recipients.length > 1
                ? `المستلمون (${recipients.length})`
                : "المستلم"}
            </Text>
            <View style={{ gap: 6 }}>
              {recipients.map((r, i) => (
                <View key={`${r.phone}-${i}`} style={detailStyles.recRow}>
                  {recipients.length > 1 ? (
                    <View
                      style={[
                        detailStyles.recIdx,
                        { backgroundColor: colors.muted },
                      ]}
                    >
                      <Text
                        style={[
                          detailStyles.recIdxText,
                          { color: colors.foreground },
                        ]}
                      >
                        {i + 1}
                      </Text>
                    </View>
                  ) : null}
                  <View style={{ flex: 1 }}>
                    {r.name ? (
                      <Text
                        style={[
                          detailStyles.value,
                          { color: colors.foreground, textAlign: "right" },
                        ]}
                      >
                        {r.name}
                      </Text>
                    ) : null}
                    <Text
                      style={[
                        detailStyles.subValue,
                        { color: colors.mutedForeground, textAlign: "left" },
                      ]}
                    >
                      {r.phone}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {item.type === "whatsapp" && item.whatsappTarget === "group" ? (
          <DetailRow label="رابط الجروب" value={item.groupLink ?? ""} ltr />
        ) : null}

        {item.type === "email" || item.type === "call" ? (
          <DetailRow
            label={item.type === "email" ? "إلى" : "الرقم"}
            value={
              item.recipientName
                ? `${item.recipientName}\n${item.recipient}`
                : item.recipient
            }
            ltr
          />
        ) : null}

        {item.subject ? (
          <DetailRow label="الموضوع" value={item.subject} />
        ) : null}

        {item.message ? (
          <DetailRow
            label={item.type === "reminder" ? "ملاحظة" : "الرسالة"}
            value={item.message}
          />
        ) : null}

        {item.attachment ? (
          <View
            style={[
              detailStyles.row,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text
              style={[detailStyles.label, { color: colors.mutedForeground }]}
            >
              المرفق
            </Text>
            {item.attachment.kind === "image" ? (
              <Image
                source={{ uri: item.attachment.uri }}
                style={detailStyles.attachImg}
              />
            ) : (
              <View
                style={[
                  detailStyles.attachAudio,
                  { backgroundColor: colors.muted },
                ]}
              >
                <Feather name="mic" size={22} color={colors.primary} />
                <Text
                  style={[
                    detailStyles.audioLabel,
                    { color: colors.foreground },
                  ]}
                >
                  رسالة صوتية
                  {item.attachment.durationMs
                    ? ` • ${Math.round(item.attachment.durationMs / 1000)} ث`
                    : ""}
                </Text>
              </View>
            )}
          </View>
        ) : null}

        {item.type === "reminder" && item.sound && item.sound !== "default" ? (
          <DetailRow label="النغمة" value={SOUND_LABELS_AR[item.sound]} />
        ) : null}

        <PrimaryButton
          label={
            item.type === "call"
              ? "اتصل الآن"
              : item.type === "reminder"
                ? "تم"
                : isMultiSendType(item)
                  ? `إرسال للجميع (${recipients.length})`
                  : "إرسال الآن"
          }
          icon={
            item.type === "call"
              ? "phone-call"
              : item.type === "reminder"
                ? "check"
                : "send"
          }
          onPress={handleSendNow}
        />
      </ScrollView>
    </View>
  );
}

function DetailRow({
  label,
  value,
  ltr,
}: {
  label: string;
  value: string;
  ltr?: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        detailStyles.row,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Text style={[detailStyles.label, { color: colors.mutedForeground }]}>
        {label}
      </Text>
      <Text
        style={[
          detailStyles.value,
          {
            color: colors.foreground,
            textAlign: ltr ? "left" : "right",
            writingDirection: ltr ? "ltr" : "rtl",
          },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const detailStyles = StyleSheet.create({
  row: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  label: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 12,
    textAlign: "right",
    writingDirection: "rtl",
  },
  value: {
    fontFamily: "Cairo_500Medium",
    fontSize: 15,
    lineHeight: 24,
  },
  subValue: {
    fontFamily: "Cairo_500Medium",
    fontSize: 13,
  },
  recRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  recIdx: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  recIdxText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 12,
  },
  attachImg: {
    width: "100%",
    height: 220,
    borderRadius: 12,
    resizeMode: "cover",
  },
  attachAudio: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 12,
  },
  audioLabel: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
  },
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
  },
  notFound: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 16,
    textAlign: "center",
    writingDirection: "rtl",
  },
  topBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 17,
    textAlign: "center",
    writingDirection: "rtl",
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  heroRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 14,
  },
  typeLabel: {
    fontFamily: "Cairo_500Medium",
    fontSize: 12,
    textAlign: "right",
    writingDirection: "rtl",
  },
  title: {
    fontFamily: "Cairo_700Bold",
    fontSize: 22,
    textAlign: "right",
    writingDirection: "rtl",
    marginTop: 2,
  },
  timeCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    gap: 6,
  },
  timeBig: {
    fontFamily: "Cairo_700Bold",
    fontSize: 36,
    letterSpacing: -1,
  },
  timeFull: {
    fontFamily: "Cairo_500Medium",
    fontSize: 14,
    textAlign: "center",
    writingDirection: "rtl",
  },
  relPill: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  relText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 13,
  },
});
