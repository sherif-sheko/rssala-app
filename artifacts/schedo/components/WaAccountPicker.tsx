import { FontAwesome5 } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { WhatsAppPackage, WA_PACKAGE_LABELS } from "@/lib/types";
import { getInstalledWhatsAppApps } from "@/modules/wa-auto-sender";

interface Props {
  value: WhatsAppPackage;
  onChange: (next: WhatsAppPackage) => void;
}

const ALL: WhatsAppPackage[] = ["com.whatsapp", "com.whatsapp.w4b"];

export function WaAccountPicker({ value, onChange }: Props) {
  const colors = useColors();
  const [available, setAvailable] = useState<WhatsAppPackage[]>(ALL);

  useEffect(() => {
    const installed = getInstalledWhatsAppApps();
    if (installed.length > 0) setAvailable(installed);
    // Auto-select the first available if current value isn't installed
    if (!installed.includes(value) && installed.length > 0) {
      onChange(installed[0]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.row}>
      {available.map((pkg) => {
        const active = pkg === value;
        const isWaBusiness = pkg === "com.whatsapp.w4b";
        return (
          <Pressable
            key={pkg}
            onPress={() => onChange(pkg)}
            style={({ pressed }) => [
              styles.btn,
              {
                backgroundColor: active ? "#25D366" : colors.card,
                borderColor: active ? "#25D366" : colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <FontAwesome5
              name="whatsapp"
              size={20}
              color={active ? "#fff" : "#25D366"}
            />
            <View>
              <Text
                style={[
                  styles.label,
                  { color: active ? "#fff" : colors.foreground },
                ]}
              >
                {WA_PACKAGE_LABELS[pkg]}
              </Text>
              {isWaBusiness && (
                <Text
                  style={[
                    styles.sub,
                    { color: active ? "rgba(255,255,255,0.8)" : colors.mutedForeground },
                  ]}
                >
                  للأعمال
                </Text>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  btn: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  label: {
    fontFamily: "Cairo_700Bold",
    fontSize: 13,
    textAlign: "center",
    writingDirection: "rtl",
  },
  sub: {
    fontFamily: "Cairo_400Regular",
    fontSize: 10,
    textAlign: "center",
    writingDirection: "rtl",
  },
});
