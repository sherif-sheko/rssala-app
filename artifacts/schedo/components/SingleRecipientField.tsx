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

import { InputRow } from "@/components/InputRow";
import { useColors } from "@/hooks/useColors";

interface Props {
  label: string;
  placeholder: string;
  value: string;
  name: string;
  onChangeValue: (v: string) => void;
  onChangeName: (n: string) => void;
  isPhone?: boolean;
}

export function SingleRecipientField({
  label,
  placeholder,
  value,
  name,
  onChangeValue,
  onChangeName,
  isPhone = true,
}: Props) {
  const colors = useColors();
  const [busy, setBusy] = useState(false);

  const pickContact = async () => {
    if (Platform.OS === "web") {
      Alert.alert("غير متاح", "اختيار جهات الاتصال يعمل على الموبايل فقط.");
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
      const contactName =
        contact.name ??
        [contact.firstName, contact.lastName].filter(Boolean).join(" ") ??
        "";
      onChangeValue(phone);
      if (contactName) onChangeName(contactName);
    } catch {
      Alert.alert("خطأ", "تعذر فتح قائمة جهات الاتصال.");
    } finally {
      setBusy(false);
    }
  };

  if (value) {
    return (
      <View style={styles.wrapper}>
        <View
          style={[
            styles.chip,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => {
              onChangeValue("");
              onChangeName("");
            }}
            hitSlop={8}
            style={[styles.removeBtn, { backgroundColor: colors.muted }]}
          >
            <Feather name="x" size={14} color={colors.mutedForeground} />
          </Pressable>
          <View style={{ flex: 1, alignItems: "flex-end" }}>
            {name ? (
              <Text
                style={[styles.chipName, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {name}
              </Text>
            ) : null}
            <Text
              style={[styles.chipPhone, { color: colors.mutedForeground }]}
              numberOfLines={1}
            >
              {value}
            </Text>
          </View>
          <Pressable
            onPress={pickContact}
            hitSlop={8}
            style={[
              styles.changeBtn,
              {
                backgroundColor: colors.muted,
                borderColor: colors.border,
              },
            ]}
          >
            <Feather name="repeat" size={14} color={colors.primary} />
            <Text style={[styles.changeLabel, { color: colors.primary }]}>
              تغيير
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      {isPhone ? (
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
            {busy ? "جاري الفتح..." : "اختر من جهات الاتصال"}
          </Text>
        </Pressable>
      ) : null}

      <InputRow
        label={label}
        value={value}
        onChangeText={onChangeValue}
        placeholder={placeholder}
        keyboardType={
          isPhone
            ? Platform.OS === "ios"
              ? "phone-pad"
              : "default"
            : "email-address"
        }
        textAlign={isPhone ? "left" : "left"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 10,
  },
  chip: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  chipName: {
    fontFamily: "Cairo_700Bold",
    fontSize: 15,
    textAlign: "right",
    writingDirection: "rtl",
  },
  chipPhone: {
    fontFamily: "Cairo_500Medium",
    fontSize: 13,
    textAlign: "left",
  },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  changeBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  changeLabel: {
    fontFamily: "Cairo_700Bold",
    fontSize: 12,
    writingDirection: "rtl",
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
});
