const AR_DAYS = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

const AR_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function diffInDays(a: Date, b: Date): number {
  const ms = startOfDay(a).getTime() - startOfDay(b).getTime();
  return Math.round(ms / 86400000);
}

export function formatDayLabel(date: Date): string {
  const today = new Date();
  const d = diffInDays(date, today);
  if (d === 0) return "اليوم";
  if (d === 1) return "غدًا";
  if (d === -1) return "أمس";
  if (d < 0) return "سابق";
  if (d < 7) return AR_DAYS[date.getDay()] ?? "";
  return `${date.getDate()} ${AR_MONTHS[date.getMonth()] ?? ""}`;
}

export function formatTime(date: Date): string {
  let h = date.getHours();
  const m = date.getMinutes();
  const ampm = h >= 12 ? "م" : "ص";
  h = h % 12;
  if (h === 0) h = 12;
  const mm = m < 10 ? `0${m}` : `${m}`;
  return `${h}:${mm} ${ampm}`;
}

export function formatFullDate(date: Date): string {
  return `${AR_DAYS[date.getDay()]}، ${date.getDate()} ${AR_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatRelative(date: Date): string {
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffMin = Math.round(diffMs / 60000);
  if (diffMs < 0) {
    const past = -diffMin;
    if (past < 60) return `منذ ${past} دقيقة`;
    if (past < 1440) return `منذ ${Math.round(past / 60)} ساعة`;
    return formatFullDate(date);
  }
  if (diffMin < 1) return "الآن";
  if (diffMin < 60) return `بعد ${diffMin} دقيقة`;
  if (diffMin < 1440) return `بعد ${Math.round(diffMin / 60)} ساعة`;
  const days = Math.round(diffMin / 1440);
  if (days < 30) return `بعد ${days} يوم`;
  return formatFullDate(date);
}

export function groupByDay(
  items: { scheduledAt: string }[],
): Map<string, typeof items> {
  const map = new Map<string, typeof items>();
  const sorted = [...items].sort(
    (a, b) =>
      new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  );
  for (const item of sorted) {
    const d = new Date(item.scheduledAt);
    const key = startOfDay(d).toISOString();
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return map;
}
