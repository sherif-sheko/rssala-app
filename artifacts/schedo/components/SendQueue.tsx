import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrimaryButton } from "@/components/PrimaryButton";
import { useColors } from "@/hooks/useColors";
import {
  getRecipients,
  sendSmsToOne,
  sendWhatsappToOne,
} from "@/lib/actions";
import { ScheduleItem } from "@/lib/types";

interface Props {
  item: ScheduleItem;
  onClose: () => void;
  onAllSent: () => void;
}

export function SendQueue({ item, onClose, onAllSent }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const recipients = getRecipients(item);
  const [sentIdx, setSentIdx] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);

  const currentIdx = recipients.findIndex((_, i) => !sentIdx.has(i));
  const allDone = currentIdx === -1;
  const message = item.message ?? "";
  const total = recipients.length;
  const doneCount = sentIdx.size;
  const progress = total ? doneCount / total : 0;

  const sendCurrent = async () => {
    if (currentIdx === -1 || busy) return;
    setBusy(true);
    const r = recipients[currentIdx];
    try {
      if (item.type === "whatsapp") {
        await sendWhatsappToOne(
          r,
          message,
          item.attachment?.uri,
          item.attachment?.mimeType,
        );
      } else {
        await sendSmsToOne(r, message);
      }
    } finally {
      setSentIdx((prev) => {
        const next = new Set(prev);
        next.add(currentIdx);
        return next;
      });
      setBusy(false);
    }
  };

  const skipCurrent = () => {
    if (currentIdx === -1) return;
    setSentIdx((prev) => {
      const next = new Set(prev);
      next.add(currentIdx);
      return next;
    });
  };

  const handleFinish = () => {
    onAllSent();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBar,
          { borderBottomColor: colors.border, paddingTop: 8 },
        ]}
      >
        <Pressable
          onPress={onClose}
          hitSlop={12}
          style={[
            styles.iconBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Feather name="x" size={20} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.foreground }]}>
          إرسال متعدد
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 22,
          paddingBottom: insets.bottom + 32,
          gap: 18,
        }}
      >
        <View
          style={[
            styles.progressCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>
            تم إرسال
          </Text>
          <Text style={[styles.progressBig, { color: colors.foreground }]}>
            {doneCount} / {total}
          </Text>
          <View
            style={[
              styles.progressBar,
              { backgroundColor: colors.muted },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: colors.primary,
                  width: `${progress * 100}%`,
                },
              ]}
            />
          </View>
        </View>

        {!allDone ? (
          <View
            style={[
              styles.currentCard,
              { backgroundColor: colors.card, borderColor: colors.primary },
            ]}
          >
            <View style={styles.currentHeader}>
              <View
                style={[
                  styles.currentBadge,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Text
                  style={[
                    styles.currentBadgeText,
                    { color: colors.primaryForeground },
                  ]}
                >
                  التالي
                </Text>
              </View>
              <Text
                style={[
                  styles.currentIndex,
                  { color: colors.mutedForeground },
                ]}
              >
                {currentIdx + 1} من {total}
              </Text>
            </View>
            {recipients[currentIdx].name ? (
              <Text style={[styles.currentName, { color: colors.foreground }]}>
                {recipients[currentIdx].name}
              </Text>
            ) : null}
            <Text style={[styles.currentPhone, { color: colors.foreground }]}>
              {recipients[currentIdx].phone}
            </Text>

            <View style={styles.actionsRow}>
              <Pressable
                onPress={skipCurrent}
                style={({ pressed }) => [
                  styles.skipBtn,
                  {
                    backgroundColor: colors.muted,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.skipText, { color: colors.foreground }]}
                >
                  تخطي
                </Text>
              </Pressable>
              <Pressable
                onPress={sendCurrent}
                disabled={busy}
                style={({ pressed }) => [
                  styles.sendBtn,
                  {
                    backgroundColor: colors.primary,
                    opacity: pressed || busy ? 0.7 : 1,
                  },
                ]}
              >
                <Feather
                  name="send"
                  size={18}
                  color={colors.primaryForeground}
                />
                <Text
                  style={[
                    styles.sendText,
                    { color: colors.primaryForeground },
                  ]}
                >
                  إرسال
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.doneCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="check-circle" size={48} color={colors.primary} />
            <Text style={[styles.doneTitle, { color: colors.foreground }]}>
              تم الانتهاء
            </Text>
            <Text
              style={[styles.doneSub, { color: colors.mutedForeground }]}
            >
              تم فتح {doneCount} محادثة
            </Text>
          </View>
        )}

        <Text style={[styles.queueLabel, { color: colors.mutedForeground }]}>
          قائمة الانتظار
        </Text>
        <View style={{ gap: 8 }}>
          {recipients.map((r, i) => {
            const sent = sentIdx.has(i);
            const isCurrent = i === currentIdx;
            return (
              <View
                key={`${r.phone}-${i}`}
                style={[
                  styles.queueRow,
                  {
                    backgroundColor: colors.card,
                    borderColor: isCurrent ? colors.primary : colors.border,
                    opacity: sent ? 0.6 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.queueIdx,
                    {
                      backgroundColor: sent
                        ? colors.primary
                        : isCurrent
                          ? colors.primary
                          : colors.muted,
                    },
                  ]}
                >
                  {sent ? (
                    <Feather
                      name="check"
                      size={14}
                      color={colors.primaryForeground}
                    />
                  ) : (
                    <Text
                      style={[
                        styles.queueIdxText,
                        {
                          color: isCurrent
                            ? colors.primaryForeground
                            : colors.foreground,
                        },
                      ]}
                    >
                      {i + 1}
                    </Text>
                  )}
                </View>
                <View style={{ flex: 1, alignItems: "flex-end" }}>
                  {r.name ? (
                    <Text
                      style={[
                        styles.queueName,
                        { color: colors.foreground },
                      ]}
                      numberOfLines={1}
                    >
                      {r.name}
                    </Text>
                  ) : null}
                  <Text
                    style={[
                      styles.queuePhone,
                      { color: colors.mutedForeground },
                    ]}
                    numberOfLines={1}
                  >
                    {r.phone}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {allDone ? (
          <PrimaryButton label="إنهاء" icon="check" onPress={handleFinish} />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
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
  progressCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    gap: 8,
  },
  progressLabel: {
    fontFamily: "Cairo_500Medium",
    fontSize: 12,
    writingDirection: "rtl",
  },
  progressBig: {
    fontFamily: "Cairo_700Bold",
    fontSize: 28,
  },
  progressBar: {
    width: "100%",
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginTop: 4,
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  currentCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 6,
  },
  currentHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  currentBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  currentBadgeText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 11,
  },
  currentIndex: {
    fontFamily: "Cairo_500Medium",
    fontSize: 12,
    writingDirection: "rtl",
  },
  currentName: {
    fontFamily: "Cairo_700Bold",
    fontSize: 18,
    textAlign: "right",
    writingDirection: "rtl",
  },
  currentPhone: {
    fontFamily: "Cairo_500Medium",
    fontSize: 14,
    textAlign: "left",
    marginBottom: 12,
  },
  actionsRow: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  sendBtn: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  sendText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 15,
  },
  skipBtn: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    writingDirection: "rtl",
  },
  doneCard: {
    padding: 24,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    gap: 8,
  },
  doneTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 18,
    writingDirection: "rtl",
  },
  doneSub: {
    fontFamily: "Cairo_500Medium",
    fontSize: 13,
    writingDirection: "rtl",
  },
  queueLabel: {
    fontFamily: "Cairo_700Bold",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
    paddingHorizontal: 4,
    marginTop: 4,
  },
  queueRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  queueIdx: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  queueIdxText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 12,
  },
  queueName: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
  },
  queuePhone: {
    fontFamily: "Cairo_500Medium",
    fontSize: 12,
    textAlign: "left",
  },
});
