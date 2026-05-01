import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  cancelNotification,
  scheduleForItem,
} from "@/lib/notifications";
import {
  deleteItem as deleteFromStorage,
  generateId,
  loadAll,
  upsertItem,
} from "@/lib/storage";
import { ScheduleItem } from "@/lib/types";
import { syncWaAutoSend } from "@/hooks/useWaAutoSender";

const KEY = ["schedules"] as const;

export function useSchedules() {
  return useQuery({
    queryKey: KEY,
    queryFn: loadAll,
  });
}

export type SaveScheduleInput = Omit<
  ScheduleItem,
  "id" | "createdAt" | "status" | "notificationId"
> & {
  id?: string;
};

export function useSaveSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SaveScheduleInput) => {
      const existing = (await loadAll()).find((i) => i.id === input.id);
      if (existing?.notificationId) {
        await cancelNotification(existing.notificationId);
      }
      const item: ScheduleItem = {
        id: input.id ?? generateId(),
        type: input.type,
        title: input.title,
        recipient: input.recipient,
        recipientName: input.recipientName,
        recipients: input.recipients,
        whatsappTarget: input.whatsappTarget,
        groupLink: input.groupLink,
        attachment: input.attachment,
        sound: input.sound,
        message: input.message,
        subject: input.subject,
        scheduledAt: input.scheduledAt,
        repeat: input.repeat,
        status: existing?.status ?? "pending",
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        waAccountPackage: input.waAccountPackage,
      };

      // WhatsApp auto-sends directly — no notification needed for the user.
      // For all other types, schedule a local notification.
      let notificationId: string | undefined;
      if (item.type !== "whatsapp") {
        notificationId = await scheduleForItem(item);
      }

      const finalItem = { ...item, notificationId };
      await upsertItem(finalItem);
      // Schedule native auto-send (Android only, WhatsApp/SMS only)
      syncWaAutoSend(finalItem);
      return finalItem;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useDeleteSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const items = await loadAll();
      const found = items.find((i) => i.id === id);
      if (found?.notificationId) {
        await cancelNotification(found.notificationId);
      }
      if (found) syncWaAutoSend(found, true);
      await deleteFromStorage(id);
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useUpdateStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: ScheduleItem["status"];
    }) => {
      const items = await loadAll();
      const found = items.find((i) => i.id === id);
      if (!found) return null;
      const updated: ScheduleItem = { ...found, status };
      await upsertItem(updated);
      return updated;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
    },
  });
}
