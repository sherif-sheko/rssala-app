import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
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
  ScheduleStatus,
  SOUND_LABELS_AR,
  STATUS_LABELS_AR,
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
  const [confirmVisible, setConfirmVisible] = useState(false);
  const updateStatus = useUpdateStatus();

  const loadItem = useCallback(async () => {
    if (!id) return;
    const found = await getItem(id);
    setItem(found ?? null);
  }, [id]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  const handleSendNow = useCallback(async () => {
    if (!item) return;
    if (isMultiSendType(item)) {
      setSendQueueOpen(true);
      return;
    }
    await executeAction(item);
    setConfirmVisible(true);
  }, [item]);

  const confirmStatus = (status: ScheduleStatus) => {
    if (!item) return;
    setConfirmVisible(false);
    updateStatus.mutate(
      { id: item.id, status },
      {
        onSuccess: (updated) => {
          if (updated) setItem(updated);
        },
      },
    );
  };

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
    return (
      <ScheduleForm
        initial={item}
        onClose={() => {
          setEditing(false);
          loadItem();
        }}
      />
    );
  }

  if (sendQueueOpen) {
    return (
      <SendQueue
        item={item}
        onClose={() => setSendQueueOpen(false)}
        onAllSent={() => {
          setSendQueueOpen(false);
          setConfirmVisible(true);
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
  const hasSentBefore = item.status !== "pending";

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
          gap: 18,
        }}
      >
        <View style={styles.heroRow}>
          <TypeIcon type={item.type} size={64} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text
              style={[styles.typeLabel, { color: colors.mutedForeground }]}
            >
              {TYPE_LABELS_AR[item.type]}
              {item.type === "whatsapp" && item.whatsappTarget
                ? ` • ${WHATSAPP_TARGET_LABELS_AR[item.whatsappTarget]}`
                : ""}
            </Text>
            <Text style={[styles.title, { color: colors.foreground }]}>
              {item.title}
            </Text>
            <StatusChip status={item.status} />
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
            <View style={detailStyles.rowHeader}>
              <Text
                style={[
                  detailStyles.label,
                  { color: colors.mutedForeground },
                ]}
              >
                {recipients.length > 1
                  ? `المستلمون (${recipients.length})`
                  : "المستلم"}
              </Text>
              <Pressable
                onPress={() => setEditing(true)}
                style={[
                  detailStyles.changeBtn,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.muted,
                  },
                ]}
              >
                <Feather name="edit-2" size={12} color={colors.primary} />
                <Text
                  style={[
                    detailStyles.changeBtnText,
                    { color: colors.primary },
                  ]}
                >
                  تغيير
                </Text>
              </Pressable>
            </View>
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
                        {
                          color: colors.mutedForeground,
                          textAlign: "left",
                        },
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

        <View style={{ gap: 10 }}>
          <PrimaryButton
            label={
              hasSentBefore
                ? "إرسال مرة أخرى"
                : item.type === "call"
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
          {hasSentBefore ? (
            <PrimaryButton
              label="تعديل الرسالة أو جهات الاتصال"
              icon="edit-2"
              variant="ghost"
              onPress={() => setEditing(true)}
            />
          ) : null}
        </View>
      </ScrollView>

      <SendConfirmModal
        visible={confirmVisible}
        onConfirm={confirmStatus}
        onDismiss={() => setConfirmVisible(false)}
      />
    </View>
  );
}

function StatusChip({ status }: { status: ScheduleStatus }) {
  const colors = useColors();
  if (status === "pending") return null;
  const cfgMap: Partial<
    Record<
      ScheduleStatus,
      { bg: string; color: string; icon: keyof typeof Feather.glyphMap }
    >
  > = {
    done: { bg: "#dcfce7", color: "#16a34a", icon: "check-circle" },
    failed: {
      bg: colors.destructive + "22",
      color: colors.destructive,
      icon: "x-circle",
    },
    skipped: {
      bg: colors.muted,
      color: colors.mutedForeground,
      icon: "minus-circle",
    },
  };
  const c = cfgMap[status];
  if (!c) return null;
  return (
    <View style={[chipStyles.wrap, { backgroundColor: c.bg }]}>
      <Feather name={c.icon} size={13} color={c.color} />
      <Text style={[chipStyles.label, { color: c.color }]}>
        {STATUS_LABELS_AR[status]}
      </Text>
    </View>
  );
}

const chipStyles = StyleSheet.create({
  wrap: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-end",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  label: {
    fontFamily: "Cairo_700Bold",
    fontSize: 11,
    writingDirection: "rtl",
  },
});

function SendConfirmModal({
  visible,
  onConfirm,
  onDismiss,
}: {
  visible: boolean;
  onConfirm: (s: ScheduleStatus) => void;
  onDismiss: () => void;
}) {
  const colors = useColors();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <Pressable
        style={[
          modalStyles.overlay,
          { backgroundColor: "rgba(0,0,0,0.5)" },
        ]}
        onPress={onDismiss}
      >
        <Pressable
          style={[
            modalStyles.sheet,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
          onPress={() => {}}
        >
          <Text style={[modalStyles.title, { color: colors.foreground }]}>
            هل تم الإرسال بنجاح؟
          </Text>
          <Text style={[modalStyles.sub, { color: colors.mutedForeground }]}>
            سيتم تحديث حالة الجدولة بناءً على اختيارك.
          </Text>
          <View style={modalStyles.btns}>
            <Pressable
              onPress={() => onConfirm("failed")}
              style={({ pressed }) => [
                modalStyles.btn,
                {
                  backgroundColor: pressed
                    ? colors.destructive + "44"
                    : colors.destructive + "22",
                  borderColor: colors.destructive,
                  flex: 1,
                },
              ]}
            >
              <Feather name="x-circle" size={18} color={colors.destructive} />
              <Text
                style={[modalStyles.btnText, { color: colors.destructive }]}
              >
                لا، لم يتم
              </Text>
            </Pressable>
            <Pressable
              onPress={() => onConfirm("done")}
              style={({ pressed }) => [
                modalStyles.btn,
                {
                  backgroundColor: pressed ? "#16a34a" : "#22c55e",
                  borderColor: "#16a34a",
                  flex: 1,
                },
              ]}
            >
              <Feather name="check-circle" size={18} color="#fff" />
              <Text style={[modalStyles.btnText, { color: "#fff" }]}>
                نعم، تم ✓
              </Text>
            </Pressable>
          </View>
          <Pressable onPress={onDismiss} style={modalStyles.later}>
            <Text
              style={[
                modalStyles.laterText,
                { color: colors.mutedForeground },
              ]}
            >
              سأرسل لاحقًا
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 24,
    paddingHorizontal: 16,
  },
  sheet: {
    width: "100%",
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    gap: 12,
    alignItems: "center",
  },
  title: {
    fontFamily: "Cairo_700Bold",
    fontSize: 18,
    textAlign: "center",
    writingDirection: "rtl",
  },
  sub: {
    fontFamily: "Cairo_500Medium",
    fontSize: 13,
    textAlign: "center",
    writingDirection: "rtl",
    lineHeight: 22,
  },
  btns: {
    flexDirection: "row-reverse",
    gap: 10,
    width: "100%",
    marginTop: 8,
  },
  btn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  btnText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    writingDirection: "rtl",
  },
  later: {
    paddingVertical: 8,
  },
  laterText: {
    fontFamily: "Cairo_500Medium",
    fontSize: 13,
    writingDirection: "rtl",
  },
});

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
  rowHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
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
  changeBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  changeBtnText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 11,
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
    alignItems: "flex-start",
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
