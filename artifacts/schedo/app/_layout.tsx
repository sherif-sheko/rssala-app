import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
  useFonts,
} from "@expo-google-fonts/cairo";
import Feather from "@expo/vector-icons/Feather";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { configureNotifications } from "@/lib/notifications";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const router = useRouter();

  useEffect(() => {
    configureNotifications().catch(() => {});
    let sub: { remove: () => void } | null = null;
    // Dynamically import Notifications to avoid Expo Go push-notification warning
    // at module load time. Local notifications still work; only remote push is removed.
    if (Platform.OS !== "web") {
      const origError = console.error.bind(console);
      console.error = (...args: unknown[]) => {
        const msg = typeof args[0] === "string" ? args[0] : "";
        if (msg.includes("expo-notifications") && msg.includes("Expo Go"))
          return;
        origError(...args);
      };
      import("expo-notifications")
        .then((Notifications) => {
          console.error = origError;
          try {
            sub = Notifications.addNotificationResponseReceivedListener(
              (response) => {
                try {
                  const itemId = (
                    response.notification.request.content.data as {
                      itemId?: string;
                    }
                  )?.itemId;
                  if (itemId) {
                    router.push(`/edit/${itemId}`);
                  }
                } catch {
                  // ignore navigation error
                }
              },
            );
          } catch {
            // listener not supported in this environment
          }
        })
        .catch(() => {
          console.error = origError;
        });
    }
    return () => {
      try {
        sub?.remove();
      } catch {
        // ignore
      }
    };
  }, [router]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#FAFAF7" },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="new"
        options={{
          presentation: Platform.OS === "ios" ? "modal" : "card",
          animation: "slide_from_bottom",
        }}
      />
      <Stack.Screen
        name="edit/[id]"
        options={{
          presentation: Platform.OS === "ios" ? "modal" : "card",
          animation: "slide_from_bottom",
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  // Cairo + lightweight icon fonts (Feather ~55KB, Ionicons ~340KB).
  // These must load before the app renders for correct text and common icons.
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
    ...Feather.font,
    ...Ionicons.font,
    ...FontAwesome5.font,
  });

  // Safety timeout: render the app after 4 s even if fonts are still loading
  // (e.g. very slow network). Icons may briefly appear as boxes but the app
  // will at least be usable.
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 4000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError || timedOut) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, timedOut]);

  if (!fontsLoaded && !fontError && !timedOut) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <RootLayoutNav />
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
