export function formatCents(cents: number): string {
  if (!Number.isFinite(cents)) return '—';
  return (cents / 100).toLocaleString('en-HK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatHKD(cents: number): string {
  return `HK$ ${formatCents(cents)}`;
}

export function formatPercent(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return '—';
  return `${value.toFixed(digits)}%`;
}

const HKT_DATE = new Intl.DateTimeFormat('zh-HK', {
  timeZone: 'Asia/Hong_Kong',
  month: 'long',
  day: 'numeric',
});

const HKT_WEEKDAY = new Intl.DateTimeFormat('zh-HK', {
  timeZone: 'Asia/Hong_Kong',
  weekday: 'short',
});

/** "2026-12-02" → "12月2日"（以香港時間顯示，避免時區偏差） */
export function formatDateLabel(isoDate: string): string {
  const parsed = new Date(`${isoDate}T12:00:00+08:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return HKT_DATE.format(parsed);
}

export function formatWeekday(isoDate: string): string {
  const parsed = new Date(`${isoDate}T12:00:00+08:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  return HKT_WEEKDAY.format(parsed);
}

/** 由 updatedAtHKT（例如 "2/12/2026 上午6:02:12"）取出 "06:02" */
export function formatUpdatedTime(value: string): string {
  const match = value.match(/(上午|下午)?\s*(\d{1,2}):(\d{2})/);
  if (!match) return '';
  const [, meridiem, hourText, minute] = match;
  let hour = Number.parseInt(hourText, 10);
  if (meridiem === '下午' && hour < 12) hour += 12;
  if (meridiem === '上午' && hour === 12) hour = 0;
  return `${String(hour).padStart(2, '0')}:${minute}`;
}
