import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DateTimeRow } from "@/components/DateTimeRow";
import { InputRow } from "@/components/InputRow";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RepeatPicker } from "@/components/RepeatPicker";
import { TypePicker } from "@/components/TypePicker";
import { useColors } from "@/hooks/useColors";
import {
  SaveScheduleInput,
  useDeleteSchedule,
  useSaveSchedule,
} from "@/hooks/useSchedules";
import {
  RepeatMode,
  ScheduleItem,
  ScheduleType,
  TYPE_LABELS_AR,
} from "@/lib/types";

interface Props {
  initial?: ScheduleItem;
  onClose: () => void;
}

function defaultDate(): Date {
  const d = new Date();
  d.setMinutes(d.getMinutes() + 30);
  d.setSeconds(0, 0);
  return d;
}

export function ScheduleForm({ initial, onClose }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const save = useSaveSchedule();
  const remove = useDeleteSchedule();

  const [type, setType] = useState<ScheduleType>(initial?.type ?? "whatsapp");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [recipient, setRecipient] = useState(initial?.recipient ?? "");
  const [recipientName, setRecipientName] = useState(
    initial?.recipientName ?? "",
  );
  const [message, setMessage] = useState(initial?.message ?? "");
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [date, setDate] = useState<Date>(
    initial ? new Date(initial.scheduledAt) : defaultDate(),
  );
  const [repeat, setRepeat] = useState<RepeatMode>(initial?.repeat ?? "none");

  const recipientLabel = useMemo(() => {
    if (type === "email") return "عنوان البريد";
    if (type === "reminder") return "العنوان";
    return "رقم الهاتف";
  }, [type]);

  const recipientPlaceholder = useMemo(() => {
    if (type === "email") return "example@mail.com";
    if (type === "reminder") return "ما الذي تريد تذكيره؟";
    return "+20xxxxxxxxxx";
  }, [type]);

  const showRecipientName = type !== "reminder";
  const showSubject = type === "email";
  const showMessage = type !== "call";
  const showRecipient = type !== "reminder";

  const canSave = useMemo(() => {
    if (!title.trim()) return false;
    if (type === "reminder") return true;
    if (!recipient.trim()) return false;
    return true;
  }, [title, recipient, type]);

  const handleSave = () => {
    if (!canSave) return;
    if (date.getTime() <= Date.now()) {
      Alert.alert("الوقت غير صحيح", "اختر وقتًا في المستقبل.");
      return;
    }
    const input: SaveScheduleInput = {
      id: initial?.id,
      type,
      title: title.trim(),
      recipient: type === "reminder" ? title.trim() : recipient.trim(),
      recipientName: recipientName.trim() || undefined,
      message: message.trim() || undefined,
      subject: subject.trim() || undefined,
      scheduledAt: date.toISOString(),
      repeat,
    };
    save.mutate(input, {
      onSuccess: () => onClose(),
    });
  };

  const handleDelete = () => {
    if (!initial) return;
    Alert.alert("حذف الجدولة", "لا يمكن التراجع عن هذا.", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: () =>
          remove.mutate(initial.id, { onSuccess: () => onClose() }),
      },
    ]);
  };

  const webTopInset = Platform.OS === "web" ? 0 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBar,
          {
            borderBottomColor: colors.border,
            paddingTop: webTopInset + 8,
          },
        ]}
      >
        <Pressable
          onPress={onClose}
          hitSlop={12}
          style={({ pressed }) => [
            styles.iconBtn,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Feather name="x" size={20} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.foreground }]}>
          {initial ? "تعديل الجدولة" : "جدولة جديدة"}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 18,
          paddingBottom: insets.bottom + webBottomInset + 140,
          gap: 18,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.sectionGap}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            النوع
          </Text>
          <TypePicker value={type} onChange={setType} />
        </View>

        <View style={styles.sectionGap}>
          <InputRow
            label="عنوان الجدولة"
            value={title}
            onChangeText={setTitle}
            placeholder={`مثال: تهنئة ${TYPE_LABELS_AR[type]}`}
          />
        </View>

        {showRecipient ? (
          <View style={styles.sectionGap}>
            <InputRow
              label={recipientLabel}
              value={recipient}
              onChangeText={setRecipient}
              placeholder={recipientPlaceholder}
              keyboardType={
                type === "email"
                  ? "email-address"
                  : Platform.OS === "ios"
                    ? "phone-pad"
                    : "default"
              }
              textAlign="left"
            />
          </View>
        ) : null}

        {showRecipientName ? (
          <View style={styles.sectionGap}>
            <InputRow
              label="اسم المستلم (اختياري)"
              value={recipientName}
              onChangeText={setRecipientName}
              placeholder="مثلًا: أحمد"
            />
          </View>
        ) : null}

        {showSubject ? (
          <View style={styles.sectionGap}>
            <InputRow
              label="الموضوع"
              value={subject}
              onChangeText={setSubject}
              placeholder="موضوع البريد"
            />
          </View>
        ) : null}

        {showMessage ? (
          <View style={styles.sectionGap}>
            <InputRow
              label={type === "reminder" ? "الملاحظة" : "نص الرسالة"}
              value={message}
              onChangeText={setMessage}
              placeholder={
                type === "reminder"
                  ? "تفاصيل التذكير..."
                  : "اكتب الرسالة هنا..."
              }
              multiline
            />
          </View>
        ) : null}

        <View style={styles.sectionGap}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            متى؟
          </Text>
          <DateTimeRow value={date} onChange={setDate} />
        </View>

        <View style={styles.sectionGap}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            التكرار
          </Text>
          <RepeatPicker value={repeat} onChange={setRepeat} />
        </View>

        <PrimaryButton
          label={initial ? "حفظ التعديلات" : "جدولة"}
          icon="check"
          onPress={handleSave}
          loading={save.isPending}
          disabled={!canSave}
        />

        {initial ? (
          <PrimaryButton
            label="حذف"
            icon="trash-2"
            variant="destructive"
            onPress={handleDelete}
            loading={remove.isPending}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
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
  sectionGap: {
    gap: 10,
  },
  sectionLabel: {
    fontFamily: "Cairo_700Bold",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
    paddingHorizontal: 4,
  },
});
