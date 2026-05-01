import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Contacts from "expo-contacts";
import Constants, { ExecutionEnvironment } from "expo-constants";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import {
  isAccessibilityServiceEnabled,
  openAccessibilitySettings,
} from "@/modules/wa-auto-sender";

const SHOWN_KEY = "permissions_onboarding_shown_v1";

/** True when running inside Expo Go (not a full native build). */
const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

interface PermItem {
  key: string;
  title: string;
  description: string;
  required: boolean;
  status: "granted" | "denied" | "unknown";
  onRequest: () => void;
}

interface Props {
  onDone: () => void;
}

export function PermissionsOnboarding({ onDone }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [contactsGranted, setContactsGranted] = useState(false);
  const [notifGranted, setNotifGranted] = useState(false);
  const [accessibilityOk, setAccessibilityOk] = useState(false);
  // Track whether user just tapped the accessibility button so we can
  // re-check status when the app comes back to the foreground.
  const awaitingAccessibility = useRef(false);

  const checkPermissions = useCallback(async () => {
    // Contacts
    const { status: cStatus } = await Contacts.getPermissionsAsync();
    setContactsGranted(cStatus === "granted");

    // Notifications
    if (Platform.OS !== "web") {
      try {
        const Notifs = await import("expo-notifications");
        const { status: nStatus } =
          await Notifs.getPermissionsAsync();
        setNotifGranted(nStatus === "granted");
      } catch {
        setNotifGranted(false);
      }
    }

    // Accessibility
    if (Platform.OS === "android") {
      try {
        setAccessibilityOk(isAccessibilityServiceEnabled());
      } catch {
        setAccessibilityOk(false);
      }
    } else {
      setAccessibilityOk(true);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const shown = await AsyncStorage.getItem(SHOWN_KEY);
      if (!shown) {
        await checkPermissions();
        setVisible(true);
      } else {
        onDone();
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-check accessibility when the app comes back to the foreground
  // (user returned from Android Accessibility Settings).
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active" && awaitingAccessibility.current) {
        awaitingAccessibility.current = false;
        if (Platform.OS === "android") {
          try {
            setAccessibilityOk(isAccessibilityServiceEnabled());
          } catch {
            // native module may not be available in Expo Go
          }
        }
      }
    });
    return () => sub.remove();
  }, []);

  const requestContacts = async () => {
    const { status } = await Contacts.requestPermissionsAsync();
    setContactsGranted(status === "granted");
  };

  const requestNotifications = async () => {
    if (Platform.OS === "web") return;
    try {
      const Notifs = await import("expo-notifications");
      const { status } = await Notifs.requestPermissionsAsync();
      setNotifGranted(status === "granted");
    } catch {
      // Expo Go may not support push notifications
      setNotifGranted(false);
    }
  };

  const requestAccessibility = () => {
    // Mark that we're waiting for the user to return from settings,
    // so the AppState listener knows to re-check accessibility on resume.
    awaitingAccessibility.current = true;
    try {
      openAccessibilitySettings();
    } catch {
      awaitingAccessibility.current = false;
    }
  };

  const handleDone = async () => {
    await AsyncStorage.setItem(SHOWN_KEY, "1");
    setVisible(false);
    onDone();
  };

  const perms: PermItem[] = [
    {
      key: "contacts",
      title: "جهات الاتصال",
      description:
        "للوصول لجهات اتصالك واختيار مستلمي الرسائل بسهولة بدلاً من كتابة الرقم يدوياً.",
      required: false,
      status: contactsGranted ? "granted" : "unknown",
      onRequest: requestContacts,
    },
    {
      key: "notifications",
      title: "الإشعارات",
      description:
        "لتلقي إشعار عند حلول موعد رسالة SMS أو مكالمة أو تذكير.",
      required: false,
      status: notifGranted ? "granted" : "unknown",
      onRequest: requestNotifications,
    },
    {
      key: "accessibility",
      title: "خدمة إمكانية الوصول",
      description: isExpoGo
        ? "هذه الميزة تعمل فقط في نسخة APK المثبتة مباشرة (ليس Expo Go). ستظهر التطبيق في قائمة الخدمات بعد تثبيت APK."
        : "ضرورية لإرسال رسائل الواتساب تلقائياً عند حلول الموعد بدون أي تدخل منك. يجب تفعيلها من الإعدادات.",
      required: !isExpoGo,
      status: isExpoGo ? "granted" : accessibilityOk ? "granted" : "denied",
      onRequest: requestAccessibility,
    },
  ];

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={() => {}}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top + 20,
            paddingBottom: insets.bottom + 20,
          },
        ]}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.headline, { color: colors.foreground }]}>
            مرحباً بك في رسالة 👋
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            يحتاج التطبيق بعض الصلاحيات للعمل بشكل صحيح. يمكنك منحها الآن أو
            لاحقاً.
          </Text>

          {perms.map((perm) => {
            const granted = perm.status === "granted";
            return (
              <View
                key={perm.key}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: granted ? "#22C55E" : colors.border,
                    borderWidth: granted ? 1.5 : 1,
                  },
                ]}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleRow}>
                    {perm.required && (
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: "#EF4444" },
                        ]}
                      >
                        <Text style={styles.badgeText}>مطلوب</Text>
                      </View>
                    )}
                    <Text
                      style={[styles.cardTitle, { color: colors.foreground }]}
                    >
                      {perm.title}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: granted ? "#22C55E" : "#D1D5DB" },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.cardDesc,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {perm.description}
                </Text>
                {!granted && (
                  <Pressable
                    onPress={perm.onRequest}
                    style={({ pressed }) => [
                      styles.grantBtn,
                      {
                        backgroundColor: colors.primary,
                        opacity: pressed ? 0.7 : 1,
                      },
                    ]}
                  >
                    <Text style={styles.grantBtnText}>
                      {perm.key === "accessibility"
                        ? "فتح إعدادات إمكانية الوصول"
                        : "منح الإذن"}
                    </Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </ScrollView>

        <Pressable
          onPress={handleDone}
          style={({ pressed }) => [
            styles.doneBtn,
            {
              backgroundColor: colors.primary,
              marginHorizontal: 24,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Text style={styles.doneBtnText}>ابدأ الاستخدام</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    gap: 16,
  },
  headline: {
    fontFamily: "Cairo_700Bold",
    fontSize: 28,
    textAlign: "right",
    writingDirection: "rtl",
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
    lineHeight: 22,
    marginBottom: 8,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitleRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  cardTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
    textAlign: "right",
    writingDirection: "rtl",
  },
  cardDesc: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
    lineHeight: 20,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 10,
    color: "#fff",
  },
  grantBtn: {
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  grantBtnText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: "#fff",
    writingDirection: "rtl",
  },
  doneBtn: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  doneBtnText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
    color: "#fff",
  },
});
