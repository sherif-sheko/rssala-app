import AsyncStorage from "@react-native-async-storage/async-storage";

import { ScheduleItem } from "./types";

const KEY = "schedo:items:v1";

export async function loadAll(): Promise<ScheduleItem[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as ScheduleItem[];
  } catch {
    return [];
  }
}

export async function saveAll(items: ScheduleItem[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(items));
}

export async function upsertItem(item: ScheduleItem): Promise<ScheduleItem[]> {
  const items = await loadAll();
  const idx = items.findIndex((i) => i.id === item.id);
  if (idx >= 0) {
    items[idx] = item;
  } else {
    items.unshift(item);
  }
  await saveAll(items);
  return items;
}

export async function deleteItem(id: string): Promise<ScheduleItem[]> {
  const items = await loadAll();
  const next = items.filter((i) => i.id !== id);
  await saveAll(next);
  return next;
}

export async function getItem(id: string): Promise<ScheduleItem | undefined> {
  const items = await loadAll();
  return items.find((i) => i.id === id);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}
