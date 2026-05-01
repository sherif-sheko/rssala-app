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
import React, { useEffect } from "react";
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
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
  });

  // Load vector-icon fonts separately so a failure there doesn't block Cairo
  useEffect(() => {
    import("expo-font").then(({ loadAsync }) => {
      import("@expo/vector-icons/Feather").then((M) =>
        loadAsync(M.default.font).catch(() => {}),
      );
      import("@expo/vector-icons/Ionicons").then((M) =>
        loadAsync(M.default.font).catch(() => {}),
      );
      import("@expo/vector-icons/FontAwesome5").then((M) =>
        loadAsync(M.default.font).catch(() => {}),
      );
    });
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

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
