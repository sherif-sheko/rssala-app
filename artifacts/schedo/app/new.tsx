import { useRouter } from "expo-router";
import React from "react";

import { ScheduleForm } from "@/components/ScheduleForm";

export default function NewScheduleScreen() {
  const router = useRouter();
  return <ScheduleForm onClose={() => router.back()} />;
}
