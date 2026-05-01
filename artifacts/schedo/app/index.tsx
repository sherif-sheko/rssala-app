import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AutoSendSetupBanner } from "@/components/AutoSendSetup";
import { EmptyState } from "@/components/EmptyState";
import { PermissionsOnboarding } from "@/components/PermissionsOnboarding";
import { ScheduleCard } from "@/components/ScheduleCard";
import { SectionHeader } from "@/components/SectionHeader";
import { useColors } from "@/hooks/useColors";
import {
  useDeleteSchedule,
  useSchedules,
} from "@/hooks/useSchedules";
import { formatDayLabel, groupByDay } from "@/lib/format";
import { ScheduleItem } from "@/lib/types";

type Row =
  | { kind: "header"; key: string; title: string; count: number }
  | { kind: "item"; key: string; item: ScheduleItem };

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [onboardingDone, setOnboardingDone] = useState(false);
  const { data: items = [], isLoading, refetch, isRefetching } = useSchedules();
  const deleteSchedule = useDeleteSchedule();

  const { rows, upcomingCount } = useMemo(() => {
    const upcoming = items.filter((i) => {
      const d = new Date(i.scheduledAt);
      return d.getTime() >= Date.now() - 60 * 60 * 1000;
    });
    const past = items.filter((i) => {
      const d = new Date(i.scheduledAt);
      return d.getTime() < Date.now() - 60 * 60 * 1000;
    });

    const grouped = groupByDay(upcoming);
    const rs: Row[] = [];
    grouped.forEach((dayItems, key) => {
      const date = new Date(key);
      rs.push({
        kind: "header",
        key: `h-${key}`,
        title: formatDayLabel(date),
        count: dayItems.length,
      });
      dayItems.forEach((it) => {
        rs.push({ kind: "item", key: it.id, item: it as ScheduleItem });
      });
    });

    if (past.length > 0) {
      rs.push({
        kind: "header",
        key: "h-past",
        title: "السابقة",
        count: past.length,
      });
      past
        .sort(
          (a, b) =>
            new Date(b.scheduledAt).getTime() -
            new Date(a.scheduledAt).getTime(),
        )
        .forEach((it) => {
          rs.push({ kind: "item", key: `p-${it.id}`, item: it });
        });
    }

    return { rows: rs, upcomingCount: upcoming.length };
  }, [items]);

  const onLongPress = (item: ScheduleItem) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    Alert.alert(item.title || "هذا العنصر", "هل تريد حذفه؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: () => deleteSchedule.mutate(item.id),
      },
    ]);
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <PermissionsOnboarding onDone={() => setOnboardingDone(true)} />
      <StatusBar barStyle="dark-content" />
      <View style={[styles.headerWrap, { paddingTop: insets.top + webTopInset }]}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
              مرحبًا 👋
            </Text>
            <Text style={[styles.title, { color: colors.foreground }]}>
              جدولك
            </Text>
          </View>
          <View
            style={[styles.statBadge, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Text style={[styles.statNumber, { color: colors.foreground }]}>
              {upcomingCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              قادم
            </Text>
          </View>
        </View>
      </View>

      <AutoSendSetupBanner />

      {isLoading ? null : items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            title="لا يوجد جدول بعد"
            subtitle="ابدأ بإضافة رسالة، مكالمة أو تذكير لجدولته في الوقت المناسب."
            icon="calendar"
          />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.key}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingBottom: insets.bottom + webBottomInset + 120,
          }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => {
            if (item.kind === "header") {
              return <SectionHeader title={item.title} count={item.count} />;
            }
            return (
              <ScheduleCard
                item={item.item}
                onLongPress={() => onLongPress(item.item)}
              />
            );
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => refetch()}
              tintColor={colors.primary}
            />
          }
        />
      )}

      <View
        pointerEvents="box-none"
        style={[
          styles.fabWrap,
          { bottom: insets.bottom + webBottomInset + 24 },
        ]}
      >
        <Pressable
          onPress={() => {
            if (Platform.OS !== "web") {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
                () => {},
              );
            }
            router.push("/new");
          }}
          style={({ pressed }) => [
            styles.fab,
            { transform: [{ scale: pressed ? 0.96 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={["#7B6FFF", "#5B4FE9"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fabGradient}
          >
            <Feather name="plus" size={26} color="#FFFFFF" />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerWrap: {
    paddingHorizontal: 22,
    paddingBottom: 8,
  },
  headerRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },
  greeting: {
    fontFamily: "Cairo_500Medium",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
  },
  title: {
    fontFamily: "Cairo_700Bold",
    fontSize: 30,
    textAlign: "right",
    writingDirection: "rtl",
    marginTop: 2,
  },
  statBadge: {
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    minWidth: 64,
  },
  statNumber: {
    fontFamily: "Cairo_700Bold",
    fontSize: 20,
  },
  statLabel: {
    fontFamily: "Cairo_500Medium",
    fontSize: 11,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: "center",
  },
  fabWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  fab: {
    borderRadius: 32,
    shadowColor: "#5B4FE9",
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  fabGradient: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
});
