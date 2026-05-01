import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { useWaAutoSetup } from "@/hooks/useWaAutoSender";

/**
 * Banner shown when the WhatsApp auto-send Accessibility Service is not enabled.
 * Only shown on Android.
 */
export function AutoSendSetupBanner() {
  const colors = useColors();
  const { accessibilityOk, refresh, openSettings } = useWaAutoSetup();

  if (Platform.OS !== "android") return null;
  if (accessibilityOk) return null;

  return (
    <Pressable
      onPress={() => {
        openSettings();
        // Re-check after returning
        setTimeout(refresh, 2000);
      }}
      style={[
        styles.banner,
        { backgroundColor: "#FFF7ED", borderColor: "#FDBA74" },
      ]}
    >
      <View style={styles.row}>
        <Feather name="alert-circle" size={18} color="#EA580C" />
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: "#9A3412" }]}>
            فعّل الإرسال التلقائي
          </Text>
          <Text style={[styles.sub, { color: "#C2410C" }]}>
            اضغط هنا لتفعيل خدمة Schedo في إعدادات إمكانية الوصول حتى تُرسل
            الرسائل تلقائياً.
          </Text>
        </View>
        <Feather name="chevron-left" size={18} color="#EA580C" />
      </View>
    </Pressable>
  );
}

/**
 * Full-screen setup card shown in Settings or on first launch.
 */
export function AutoSendSetupCard() {
  const colors = useColors();
  const { accessibilityOk, refresh, openSettings } = useWaAutoSetup();

  if (Platform.OS !== "android") return null;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.cardHeader}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: accessibilityOk ? "#dcfce7" : "#FFF7ED" },
          ]}
        >
          <Feather
            name={accessibilityOk ? "check-circle" : "zap"}
            size={28}
            color={accessibilityOk ? "#16a34a" : "#EA580C"}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>
            الإرسال التلقائي
          </Text>
          <Text
            style={[styles.cardStatus, { color: colors.mutedForeground }]}
          >
            {accessibilityOk ? "✅ مفعّل ويعمل" : "⚠️ غير مفعّل"}
          </Text>
        </View>
      </View>

      <Text style={[styles.cardDesc, { color: colors.mutedForeground }]}>
        يستخدم التطبيق خدمة إمكانية الوصول في أندرويد للضغط على زر الإرسال في
        واتساب تلقائياً في الوقت المحدد. لن يقرأ التطبيق أي رسائلك الخاصة.
      </Text>

      <Text style={[styles.stepsLabel, { color: colors.foreground }]}>
        خطوات التفعيل:
      </Text>
      <View style={{ gap: 6 }}>
        {steps.map((step, i) => (
          <View key={i} style={styles.step}>
            <View
              style={[
                styles.stepNum,
                { backgroundColor: colors.primary },
              ]}
            >
              <Text style={styles.stepNumText}>{i + 1}</Text>
            </View>
            <Text style={[styles.stepText, { color: colors.foreground }]}>
              {step}
            </Text>
          </View>
        ))}
      </View>

      {!accessibilityOk ? (
        <Pressable
          onPress={() => {
            openSettings();
            setTimeout(refresh, 3000);
          }}
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: pressed ? "#EA580C" : "#F97316" },
          ]}
        >
          <Feather name="settings" size={16} color="#fff" />
          <Text style={styles.btnText}>فتح إعدادات إمكانية الوصول</Text>
        </Pressable>
      ) : (
        <View style={[styles.btn, { backgroundColor: "#16a34a" }]}>
          <Feather name="check" size={16} color="#fff" />
          <Text style={styles.btnText}>مفعّل ✓</Text>
        </View>
      )}
    </View>
  );
}

const steps = [
  'اضغط "فتح إعدادات إمكانية الوصول"',
  'ابحث عن "Schedo إرسال تلقائي"',
  "افتحه واضغط تشغيل",
  "وافق على الإذن",
];

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 12,
  },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  title: {
    fontFamily: "Cairo_700Bold",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
  },
  sub: {
    fontFamily: "Cairo_500Medium",
    fontSize: 11,
    textAlign: "right",
    writingDirection: "rtl",
    lineHeight: 18,
    marginTop: 2,
  },
  card: {
    margin: 16,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  cardHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 17,
    textAlign: "right",
    writingDirection: "rtl",
  },
  cardStatus: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
    marginTop: 2,
  },
  cardDesc: {
    fontFamily: "Cairo_500Medium",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
    lineHeight: 22,
  },
  stepsLabel: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
  },
  step: {
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: 10,
  },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 11,
    color: "#fff",
  },
  stepText: {
    flex: 1,
    fontFamily: "Cairo_500Medium",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
    lineHeight: 22,
  },
  btn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
  },
  btnText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    color: "#fff",
    writingDirection: "rtl",
  },
});
