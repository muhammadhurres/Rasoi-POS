const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatFullDateTime(ts: number): string {
  const d = new Date(ts);
  const dayName = SHORT_DAYS[d.getDay()];
  const day = d.getDate();
  const month = MONTHS[d.getMonth()];
  const year = d.getFullYear();
  const time = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${day} ${month} ${year} • ${dayName} • ${time}`;
}

export function formatTimeOnly(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function toYMD(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toHM(ts: number): string {
  const d = new Date(ts);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function getDayName(ts: number): string {
  return DAYS[new Date(ts).getDay()];
}

export interface HistoryFilters {
  year?: string;      // e.g. "2026"
  month?: string;     // "0".."11"
  date?: string;      // "YYYY-MM-DD"
  dayOfWeek?: string; // "0".."6"
  timeFrom?: string;  // "HH:MM"
  timeTo?: string;    // "HH:MM"
  query?: string;
}

export function matchesHistoryFilters(
  ts: number,
  searchableText: string,
  filters: HistoryFilters,
): boolean {
  const d = new Date(ts);

  if (filters.year && String(d.getFullYear()) !== filters.year) {
    return false;
  }
  if (filters.month && String(d.getMonth()) !== filters.month) {
    return false;
  }
  if (filters.date && toYMD(ts) !== filters.date) {
    return false;
  }
  if (filters.dayOfWeek && String(d.getDay()) !== filters.dayOfWeek) {
    return false;
  }
  if (filters.timeFrom || filters.timeTo) {
    const hm = toHM(ts);
    if (filters.timeFrom && hm < filters.timeFrom) return false;
    if (filters.timeTo && hm > filters.timeTo) return false;
  }
  if (filters.query && filters.query.trim()) {
    const q = filters.query.trim().toLowerCase();
    if (!searchableText.toLowerCase().includes(q)) return false;
  }
  return true;
}
