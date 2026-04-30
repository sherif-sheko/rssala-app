import { Feather } from "@expo/vector-icons";
import * as Contacts from "expo-contacts";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import { MAX_RECIPIENTS, Recipient } from "@/lib/types";

interface Props {
  value: Recipient[];
  onChange: (next: Recipient[]) => void;
}

export function RecipientsField({ value, onChange }: Props) {
  const colors = useColors();
  const [busy, setBusy] = useState(false);

  const isFull = value.length >= MAX_RECIPIENTS;

  const pickContact = async () => {
    if (Platform.OS === "web") {
      Alert.alert("غير متاح", "اختيار جهات الاتصال يعمل على الموبايل فقط.");
      return;
    }
    if (isFull) {
      Alert.alert(
        "الحد الأقصى",
        `لا يمكن إضافة أكثر من ${MAX_RECIPIENTS} جهات اتصال.`,
      );
      return;
    }
    setBusy(true);
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== Contacts.PermissionStatus.GRANTED) {
        Alert.alert("الصلاحيات", "يجب السماح بالوصول إلى جهات الاتصال.");
        return;
      }
      const contact = await Contacts.presentContactPickerAsync();
      if (!contact) return;
      const phoneEntry = contact.phoneNumbers?.[0];
      if (!phoneEntry?.number) {
        Alert.alert("لا يوجد رقم", "هذه الجهة لا تحتوي على رقم هاتف.");
        return;
      }
      const phone = phoneEntry.number.replace(/\s+/g, "");
      const name =
        contact.name ??
        [contact.firstName, contact.lastName].filter(Boolean).join(" ") ??
        undefined;
      const alreadyAdded = value.some((r) => r.phone === phone);
      if (alreadyAdded) {
        Alert.alert("مضاف مسبقًا", "هذه الجهة موجودة بالفعل في القائمة.");
        return;
      }
      onChange([...value, { phone, name: name || undefined }]);
    } catch {
      Alert.alert("خطأ", "تعذر فتح قائمة جهات الاتصال.");
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <Text style={[styles.label, { color: colors.foreground }]}>
          المستلمون
        </Text>
        <Text style={[styles.counter, { color: colors.mutedForeground }]}>
          {value.length}/{MAX_RECIPIENTS}
        </Text>
      </View>
      <Text style={[styles.hint, { color: colors.mutedForeground }]}>
        اختر حتى {MAX_RECIPIENTS} جهات اتصال من هاتفك. سيفتح واتساب شيت المشاركة لترسل للكل معًا.
      </Text>

      {value.map((r, i) => (
        <View
          key={`${r.phone}-${i}`}
          style={[
            styles.chip,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => handleRemove(i)}
            hitSlop={8}
            style={[styles.removeBtn, { backgroundColor: colors.muted }]}
          >
            <Feather name="x" size={14} color={colors.mutedForeground} />
          </Pressable>
          <View style={{ flex: 1, alignItems: "flex-end" }}>
            {r.name ? (
              <Text
                style={[styles.chipName, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {r.name}
              </Text>
            ) : null}
            <Text
              style={[styles.chipPhone, { color: colors.mutedForeground }]}
              numberOfLines={1}
            >
              {r.phone}
            </Text>
          </View>
          <View
            style={[styles.indexPill, { backgroundColor: colors.muted }]}
          >
            <Text style={[styles.indexText, { color: colors.foreground }]}>
              {i + 1}
            </Text>
          </View>
        </View>
      ))}

      {!isFull ? (
        <Pressable
          onPress={pickContact}
          disabled={busy}
          style={({ pressed }) => [
            styles.pickBtn,
            {
              backgroundColor: colors.card,
              borderColor: colors.primary,
              opacity: pressed || busy ? 0.7 : 1,
            },
          ]}
        >
          <Feather
            name={busy ? "loader" : "user-plus"}
            size={20}
            color={colors.primary}
          />
          <Text style={[styles.pickLabel, { color: colors.primary }]}>
            {busy ? "جاري الفتح..." : "اختر جهة اتصال"}
          </Text>
        </Pressable>
      ) : (
        <View
          style={[
            styles.maxHintBox,
            { backgroundColor: colors.muted, borderColor: colors.border },
          ]}
        >
          <Feather name="check-circle" size={16} color={colors.primary} />
          <Text style={[styles.maxHint, { color: colors.mutedForeground }]}>
            تم اختيار الحد الأقصى ({MAX_RECIPIENTS} جهات)
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 10,
  },
  headerRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  label: {
    fontFamily: "Cairo_700Bold",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
  },
  counter: {
    fontFamily: "Cairo_700Bold",
    fontSize: 12,
  },
  hint: {
    fontFamily: "Cairo_500Medium",
    fontSize: 11,
    textAlign: "right",
    writingDirection: "rtl",
    paddingHorizontal: 4,
    lineHeight: 18,
  },
  chip: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  indexPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  indexText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 12,
  },
  chipName: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
  },
  chipPhone: {
    fontFamily: "Cairo_500Medium",
    fontSize: 12,
    textAlign: "left",
  },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  pickBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  pickLabel: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    writingDirection: "rtl",
  },
  maxHintBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  maxHint: {
    fontFamily: "Cairo_500Medium",
    fontSize: 12,
    writingDirection: "rtl",
  },
});
