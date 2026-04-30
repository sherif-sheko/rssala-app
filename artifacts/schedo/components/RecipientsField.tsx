import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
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
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");

  const canAdd = value.length < MAX_RECIPIENTS && phone.trim().length >= 4;

  const handleAdd = () => {
    if (!canAdd) return;
    onChange([
      ...value,
      { phone: phone.trim(), name: name.trim() || undefined },
    ]);
    setPhone("");
    setName("");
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
        أضف حتى {MAX_RECIPIENTS} جهات اتصال. سيتم فتح واتساب لكل واحدة على
        التوالي.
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
            style={[
              styles.removeBtn,
              { backgroundColor: colors.muted },
            ]}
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
            style={[
              styles.indexPill,
              { backgroundColor: colors.muted },
            ]}
          >
            <Text style={[styles.indexText, { color: colors.foreground }]}>
              {i + 1}
            </Text>
          </View>
        </View>
      ))}

      {value.length < MAX_RECIPIENTS ? (
        <View
          style={[
            styles.addBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="اسم (اختياري)"
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.input,
              { color: colors.foreground, borderColor: colors.border },
            ]}
          />
          <View style={styles.phoneRow}>
            <Pressable
              onPress={handleAdd}
              disabled={!canAdd}
              style={({ pressed }) => [
                styles.addBtn,
                {
                  backgroundColor: canAdd ? colors.primary : colors.muted,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather
                name="plus"
                size={20}
                color={canAdd ? colors.primaryForeground : colors.mutedForeground}
              />
            </Pressable>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="+20xxxxxxxxxx"
              placeholderTextColor={colors.mutedForeground}
              keyboardType={Platform.OS === "ios" ? "phone-pad" : "default"}
              style={[
                styles.input,
                styles.phoneInput,
                { color: colors.foreground, borderColor: colors.border },
              ]}
              onSubmitEditing={handleAdd}
              returnKeyType="done"
            />
          </View>
        </View>
      ) : (
        <Text
          style={[styles.maxHint, { color: colors.mutedForeground }]}
        >
          وصلت للحد الأقصى ({MAX_RECIPIENTS}). امسح واحدة لإضافة غيرها.
        </Text>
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
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  label: {
    fontFamily: "Cairo_700Bold",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
  },
  counter: {
    fontFamily: "Cairo_600SemiBold",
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
  maxHint: {
    fontFamily: "Cairo_500Medium",
    fontSize: 12,
    textAlign: "center",
    writingDirection: "rtl",
    paddingVertical: 8,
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
  addBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  phoneRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  input: {
    fontFamily: "Cairo_500Medium",
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    textAlign: "right",
    writingDirection: "rtl",
  },
  phoneInput: {
    flex: 1,
    textAlign: "left",
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
