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

import { AttachmentField } from "@/components/AttachmentField";
import { DateTimeRow } from "@/components/DateTimeRow";
import { InputRow } from "@/components/InputRow";
import { PrimaryButton } from "@/components/PrimaryButton";
import { RecipientsField } from "@/components/RecipientsField";
import { RepeatPicker } from "@/components/RepeatPicker";
import { SingleRecipientField } from "@/components/SingleRecipientField";
import { SoundPicker } from "@/components/SoundPicker";
import { TypePicker } from "@/components/TypePicker";
import { WaAccountPicker } from "@/components/WaAccountPicker";
import { WhatsappTargetPicker } from "@/components/WhatsappTargetPicker";
import { useColors } from "@/hooks/useColors";
import {
  SaveScheduleInput,
  useDeleteSchedule,
  useSaveSchedule,
} from "@/hooks/useSchedules";
import {
  Attachment,
  Recipient,
  ReminderSound,
  RepeatMode,
  ScheduleItem,
  ScheduleType,
  TYPE_LABELS_AR,
  WhatsappTarget,
  WhatsAppPackage,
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

function initialRecipients(initial?: ScheduleItem): Recipient[] {
  if (initial?.recipients && initial.recipients.length > 0) {
    return initial.recipients;
  }
  if (
    initial &&
    (initial.type === "whatsapp" || initial.type === "sms") &&
    initial.recipient
  ) {
    return [{ phone: initial.recipient, name: initial.recipientName }];
  }
  return [];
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
  const [recipients, setRecipients] = useState<Recipient[]>(
    initialRecipients(initial),
  );
  const [whatsappTarget, setWhatsappTarget] = useState<WhatsappTarget>(
    initial?.whatsappTarget ?? "contact",
  );
  const [waAccountPackage, setWaAccountPackage] = useState<WhatsAppPackage>(
    initial?.waAccountPackage ?? "com.whatsapp",
  );
  const [groupLink, setGroupLink] = useState(initial?.groupLink ?? "");
  const [attachment, setAttachment] = useState<Attachment | undefined>(
    initial?.attachment,
  );
  const [message, setMessage] = useState(initial?.message ?? "");
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [date, setDate] = useState<Date>(
    initial ? new Date(initial.scheduledAt) : defaultDate(),
  );
  const [repeat, setRepeat] = useState<RepeatMode>(initial?.repeat ?? "none");
  const [sound, setSound] = useState<ReminderSound>(
    initial?.sound ?? "default",
  );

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

  const showSubject = type === "email";
  const showMessage = type !== "call";

  // For call/email we keep a simple single recipient field.
  const useSingleRecipient = type === "call" || type === "email";

  // For whatsapp, the picker chooses contact|multi|group.
  const showWhatsappTargetPicker = type === "whatsapp";
  const showGroupLink = type === "whatsapp" && whatsappTarget === "group";
  const showRecipientsList =
    (type === "whatsapp" && whatsappTarget !== "group") || type === "sms";
  const showAttachment = type === "whatsapp";
  const showSoundPicker = type === "reminder";

  const canSave = useMemo(() => {
    if (!title.trim()) return false;
    if (type === "reminder") return true;
    if (useSingleRecipient) return recipient.trim().length > 0;
    if (showGroupLink) return groupLink.trim().length > 4;
    return recipients.length > 0;
  }, [
    title,
    recipient,
    type,
    useSingleRecipient,
    showGroupLink,
    groupLink,
    recipients.length,
  ]);

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert("حقل مطلوب", "من فضلك أدخل عنوان الجدولة.");
      return;
    }
    if (type === "call" || type === "email") {
      if (!recipient.trim()) {
        Alert.alert(
          "حقل مطلوب",
          type === "email"
            ? "من فضلك أدخل عنوان البريد الإلكتروني."
            : "من فضلك أدخل رقم الهاتف أو اختر جهة اتصال.",
        );
        return;
      }
    } else if (type === "whatsapp" || type === "sms") {
      if (whatsappTarget === "group") {
        if (groupLink.trim().length < 5) {
          Alert.alert("حقل مطلوب", "من فضلك أدخل رابط الجروب.");
          return;
        }
      } else if (recipients.length === 0) {
        Alert.alert("حقل مطلوب", "من فضلك اختر جهة اتصال واحدة على الأقل.");
        return;
      }
    }
    if (date.getTime() <= Date.now()) {
      Alert.alert("الوقت غير صحيح", "اختر وقتًا في المستقبل.");
      return;
    }

    let finalRecipient = "";
    let finalRecipientName: string | undefined;
    let finalRecipients: Recipient[] | undefined;
    let finalGroupLink: string | undefined;

    if (type === "reminder") {
      finalRecipient = title.trim();
    } else if (useSingleRecipient) {
      finalRecipient = recipient.trim();
      finalRecipientName = recipientName.trim() || undefined;
    } else if (showGroupLink) {
      finalGroupLink = groupLink.trim();
      finalRecipient = "جروب واتساب";
    } else {
      finalRecipients = recipients;
      finalRecipient = recipients[0]?.phone ?? "";
      finalRecipientName = recipients[0]?.name;
    }

    const input: SaveScheduleInput = {
      id: initial?.id,
      type,
      title: title.trim(),
      recipient: finalRecipient,
      recipientName: finalRecipientName,
      recipients: finalRecipients,
      whatsappTarget: type === "whatsapp" ? whatsappTarget : undefined,
      waAccountPackage: type === "whatsapp" ? waAccountPackage : undefined,
      groupLink: finalGroupLink,
      attachment: type === "whatsapp" ? attachment : undefined,
      message: message.trim() || undefined,
      subject: subject.trim() || undefined,
      sound: type === "reminder" ? sound : undefined,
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

  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBar,
          {
            borderBottomColor: colors.border,
            paddingTop: 8,
          },
        ]}
      >
        <Pressable
          onPress={onClose}
          hitSlop={12}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              opacity: pressed ? 0.6 : 1,
            },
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
        <Section label="النوع">
          <TypePicker value={type} onChange={setType} />
        </Section>

        <Section>
          <InputRow
            label="عنوان الجدولة"
            value={title}
            onChangeText={setTitle}
            placeholder={`مثال: تهنئة ${TYPE_LABELS_AR[type]}`}
          />
        </Section>

        {type === "whatsapp" ? (
          <Section label="حساب الواتساب">
            <WaAccountPicker
              value={waAccountPackage}
              onChange={setWaAccountPackage}
            />
          </Section>
        ) : null}

        {showWhatsappTargetPicker ? (
          <Section label="إرسال إلى">
            <WhatsappTargetPicker
              value={whatsappTarget}
              onChange={setWhatsappTarget}
            />
          </Section>
        ) : null}

        {useSingleRecipient ? (
          <Section>
            <SingleRecipientField
              label={recipientLabel}
              placeholder={recipientPlaceholder}
              value={recipient}
              name={recipientName}
              onChangeValue={setRecipient}
              onChangeName={setRecipientName}
              isPhone={type !== "email"}
            />
          </Section>
        ) : null}

        {showGroupLink ? (
          <Section>
            <InputRow
              label="رابط دعوة الجروب"
              value={groupLink}
              onChangeText={setGroupLink}
              placeholder="https://chat.whatsapp.com/..."
              keyboardType="url"
              textAlign="left"
            />
            <Text style={[styles.fieldHint, { color: colors.mutedForeground }]}>
              من واتساب، افتح الجروب → معلومات الجروب → دعوة عبر الرابط، وانسخه
              هنا. سيتم نسخ الرسالة تلقائيًا بانتظار اللصق.
            </Text>
          </Section>
        ) : null}

        {showRecipientsList ? (
          <Section>
            <RecipientsField value={recipients} onChange={setRecipients} />
          </Section>
        ) : null}

        {showSubject ? (
          <Section>
            <InputRow
              label="الموضوع"
              value={subject}
              onChangeText={setSubject}
              placeholder="موضوع البريد"
            />
          </Section>
        ) : null}

        {showMessage ? (
          <Section>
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
          </Section>
        ) : null}

        {showAttachment ? (
          <Section>
            <AttachmentField value={attachment} onChange={setAttachment} />
          </Section>
        ) : null}

        {showSoundPicker ? (
          <Section label="نغمة التذكير">
            <SoundPicker value={sound} onChange={setSound} />
          </Section>
        ) : null}

        <Section label="متى؟">
          <DateTimeRow value={date} onChange={setDate} />
        </Section>

        <Section label="التكرار">
          <RepeatPicker value={repeat} onChange={setRepeat} />
        </Section>

        <View
          style={[
            styles.infoBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Feather name="info" size={15} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
            عند حلول الوقت المحدد، ستصلك إشعار على هاتفك. اضغط عليه لفتح
            التطبيق وإرسال الرسالة بنقرة واحدة.
          </Text>
        </View>

        <PrimaryButton
          label={initial ? "حفظ التعديلات" : "جدولة"}
          icon="check"
          onPress={handleSave}
          loading={save.isPending}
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

function Section({
  label,
  children,
}: {
  label?: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.sectionGap}>
      {label ? (
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          {label}
        </Text>
      ) : null}
      {children}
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
  fieldHint: {
    fontFamily: "Cairo_500Medium",
    fontSize: 11,
    textAlign: "right",
    writingDirection: "rtl",
    paddingHorizontal: 4,
    lineHeight: 18,
  },
  infoBox: {
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  infoText: {
    flex: 1,
    fontFamily: "Cairo_500Medium",
    fontSize: 12,
    textAlign: "right",
    writingDirection: "rtl",
    lineHeight: 20,
  },
});
