const MS_PER_DAY = 86_400_000;

export const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

export const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

/**
 * Determine whether a year is a Gregorian leap year.
 */
export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Return the number of days in a given year (365 or 366).
 */
export function daysInYear(year) {
  return isLeapYear(year) ? 366 : 365;
}

/**
 * Parse a YYYY-MM-DD string into a UTC Date at 00:00:00Z.
 */
export function parseUtcDate(dateStr) {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error(`Invalid YYYY-MM-DD date string: "${dateStr}"`);
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    throw new Error(`Calendar date does not exist: "${dateStr}"`);
  }
  return dt;
}

/**
 * Format a Date in UTC as YYYY-MM-DD.
 */
export function formatUtcDate(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Add signed days to a YYYY-MM-DD string in UTC.
 */
export function addDaysUtc(dateStr, deltaDays) {
  const dt = parseUtcDate(dateStr);
  return formatUtcDate(new Date(dt.getTime() + deltaDays * MS_PER_DAY));
}

/**
 * Signed day difference (b - a) between two YYYY-MM-DD strings in UTC.
 */
export function diffDaysUtc(aStr, bStr) {
  return Math.round((parseUtcDate(bStr).getTime() - parseUtcDate(aStr).getTime()) / MS_PER_DAY);
}

/**
 * Return UTC weekday index (0 = Sunday .. 6 = Saturday).
 */
export function getWeekdayIndexUtc(dateStr) {
  return parseUtcDate(dateStr).getUTCDay();
}

/**
 * Return today's date in UTC as YYYY-MM-DD.
 */
export function getTodayUtcDate(now = new Date()) {
  return formatUtcDate(now);
}

/**
 * Map a contribution count to one of 6 intensity levels (0..5).
 */
export function getIntensityLevel(count) {
  if (!count || count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  if (count <= 14) return 4;
  return 5;
}

/**
 * Flatten raw weeks or days into a sorted, gap-free daily array up to endDate.
 */
export function normalizeCalendarDays(rawData, endDateStr) {
  const map = new Map();
  const rawWeeks = Array.isArray(rawData?.weeks) ? rawData.weeks : [];
  for (const week of rawWeeks) {
    for (const day of week?.contributionDays || []) {
      if (day?.date && /^\d{4}-\d{2}-\d{2}$/.test(day.date)) {
        const count = Math.max(0, Number(day.contributionCount ?? day.count ?? 0) || 0);
        map.set(day.date, (map.get(day.date) || 0) + count);
      }
    }
  }
  const rawDays = Array.isArray(rawData?.days) ? rawData.days : [];
  for (const day of rawDays) {
    if (day?.date && /^\d{4}-\d{2}-\d{2}$/.test(day.date)) {
      const count = Math.max(0, Number(day.contributionCount ?? day.count ?? 0) || 0);
      map.set(day.date, (map.get(day.date) || 0) + count);
    }
  }

  const dates = Array.from(map.keys()).sort();
  if (!dates.length) return [];

  const resolvedEnd = endDateStr && endDateStr >= dates[dates.length - 1]
    ? endDateStr
    : dates[dates.length - 1];
  const minStart = addDaysUtc(resolvedEnd, -364);
  const start = dates[0] < minStart ? dates[0] : minStart;

  const result = [];
  const totalSpan = diffDaysUtc(start, resolvedEnd);
  for (let i = 0; i <= totalSpan; i++) {
    const date = addDaysUtc(start, i);
    result.push({ date, count: map.get(date) || 0 });
  }
  return result;
}

/**
 * Group normalized days into Sunday-aligned weeks (up to 53 columns) for the heatmap.
 */
export function buildCalendarWeeks(days, todayStr) {
  if (!days.length) return [];
  const dayMap = new Map(days.map(d => [d.date, d.count]));
  const lastDate = days[days.length - 1].date;
  const firstCandidate = addDaysUtc(lastDate, -364);
  const startSunday = addDaysUtc(firstCandidate, -getWeekdayIndexUtc(firstCandidate));
  const totalDays = diffDaysUtc(startSunday, lastDate) + 1;
  const numWeeks = Math.min(53, Math.ceil(totalDays / 7));

  const weeks = [];
  for (let w = 0; w < numWeeks; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const date = addDaysUtc(startSunday, w * 7 + d);
      const isFuture = date > lastDate;
      const count = isFuture ? 0 : (dayMap.get(date) || 0);
      contributionDays.push({
        date,
        count,
        level: getIntensityLevel(count),
        isToday: date === todayStr,
        isFuture
      });
    }
    weeks.push({ contributionDays });
  }
  return weeks;
}
