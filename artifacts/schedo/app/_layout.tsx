import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
  useFonts,
} from "@expo-google-fonts/cairo";
import { useRouter, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { Alert, Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { configureNotifications } from "@/lib/notifications";
import { getLastCrash, clearLastCrash } from "@/modules/wa-auto-sender";

try {
  SplashScreen.preventAutoHideAsync();
} catch {
  // ignore if splash screen is not available
}

const queryClient = new QueryClient();

function RootLayoutNav() {
  const router = useRouter();

  // Check for crash from previous session and display it
  useEffect(() => {
    try {
      const crash = getLastCrash();
      if (crash) {
        clearLastCrash();
        Alert.alert(
          "تقرير خطأ (Debug)",
          crash.slice(0, 1500),
          [{ text: "حسناً" }],
        );
      }
    } catch {
      // ignore
    }
  }, []);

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
  // Load Cairo + icon fonts from local assets (avoids pnpm symlink issues in
  // Expo Go). Font key names must match what each icon component expects:
  //   Feather → "Feather", Ionicons → "Ionicons",
  //   FontAwesome5 brand → "FontAwesome5Free-Brand"
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Feather: require("../assets/fonts/Feather.ttf"),
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Ionicons: require("../assets/fonts/Ionicons.ttf"),
    // Only the Brands sub-font is needed (WhatsApp logo)
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    "FontAwesome5Free-Brand": require("../assets/fonts/FontAwesome5_Brands.ttf"),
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
            <RootLayoutNav />
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
