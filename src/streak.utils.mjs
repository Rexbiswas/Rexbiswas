import {
  addDaysUtc,
  diffDaysUtc,
  getWeekdayIndexUtc,
  MONTH_NAMES,
  WEEKDAY_NAMES
} from "./calendar.utils.mjs";

/**
 * Calculate the current active streak up to todayStr (allowing today to be 0 if yesterday was active).
 */
export function calculateCurrentStreak(days, todayStr) {
  if (!days.length || !todayStr) {
    return { length: 0, startDate: null, endDate: null };
  }
  const map = new Map(days.map(d => [d.date, d.count]));
  let cursor = todayStr;
  if ((map.get(cursor) || 0) <= 0) {
    const yesterday = addDaysUtc(todayStr, -1);
    if ((map.get(yesterday) || 0) <= 0) {
      return { length: 0, startDate: null, endDate: null };
    }
    cursor = yesterday;
  }

  const endDate = cursor;
  let length = 0;
  let startDate = cursor;
  while ((map.get(cursor) || 0) > 0) {
    startDate = cursor;
    length++;
    cursor = addDaysUtc(cursor, -1);
  }
  return { length, startDate, endDate };
}

/**
 * Calculate the longest consecutive streak of active days.
 */
export function calculateLongestStreak(days) {
  let best = { length: 0, startDate: null, endDate: null };
  let runLen = 0;
  let runStart = null;
  let prevDate = null;

  for (const d of days) {
    if (d.count > 0) {
      if (runLen > 0 && prevDate && diffDaysUtc(prevDate, d.date) === 1) {
        runLen++;
      } else {
        runLen = 1;
        runStart = d.date;
      }
      if (runLen > best.length) {
        best = { length: runLen, startDate: runStart, endDate: d.date };
      }
      prevDate = d.date;
    } else {
      runLen = 0;
      runStart = null;
      prevDate = null;
    }
  }
  return best;
}

/**
 * Find the single most productive day.
 */
export function calculateBestDay(days) {
  let best = null;
  for (const d of days) {
    if (d.count > 0 && (!best || d.count > best.count)) {
      best = {
        date: d.date,
        count: d.count,
        weekday: WEEKDAY_NAMES[getWeekdayIndexUtc(d.date)]
      };
    }
  }
  return best;
}

/**
 * Find the weekday with the highest cumulative contributions.
 */
export function calculateMostProductiveWeekday(days) {
  const totals = Array(7).fill(0);
  for (const d of days) {
    if (d.count > 0) totals[getWeekdayIndexUtc(d.date)] += d.count;
  }
  let bestIdx = 0;
  for (let i = 1; i < 7; i++) {
    if (totals[i] > totals[bestIdx]) bestIdx = i;
  }
  if (totals[bestIdx] === 0) return null;
  return { name: WEEKDAY_NAMES[bestIdx], count: totals[bestIdx] };
}

/**
 * Calculate monthly totals, most productive month, monthly average, and month-over-month comparison.
 */
export function calculateMonthlyAnalytics(days, referenceDateStr) {
  if (!days.length) {
    return {
      months: [],
      mostProductiveMonth: null,
      monthlyAverage: 0,
      currentMonthTotal: 0,
      previousMonthTotal: 0,
      momDelta: 0,
      momPercent: null
    };
  }

  const monthMap = new Map();
  for (const d of days) {
    const key = d.date.slice(0, 7);
    monthMap.set(key, (monthMap.get(key) || 0) + d.count);
  }

  const keys = Array.from(monthMap.keys()).sort().slice(-12);
  const months = keys.map(key => {
    const [y, m] = key.split("-").map(Number);
    return {
      key,
      label: MONTH_NAMES[m - 1],
      year: y,
      total: monthMap.get(key) || 0
    };
  });

  let mostProductiveMonth = null;
  let sum = 0;
  for (const m of months) {
    sum += m.total;
    if (m.total > 0 && (!mostProductiveMonth || m.total > mostProductiveMonth.total)) {
      mostProductiveMonth = m;
    }
  }

  const monthlyAverage = months.length ? Number((sum / months.length).toFixed(1)) : 0;
  const currentKey = referenceDateStr ? referenceDateStr.slice(0, 7) : keys[keys.length - 1];
  const currentIdx = months.findIndex(m => m.key === currentKey);
  const curr = currentIdx >= 0 ? months[currentIdx] : months[months.length - 1];
  const prev = currentIdx > 0
    ? months[currentIdx - 1]
    : (months.length >= 2 ? months[months.length - 2] : null);

  const currentMonthTotal = curr ? curr.total : 0;
  const previousMonthTotal = prev ? prev.total : 0;
  const momDelta = currentMonthTotal - previousMonthTotal;
  const momPercent = previousMonthTotal > 0
    ? Math.round((momDelta / previousMonthTotal) * 100)
    : null;

  return {
    months,
    mostProductiveMonth,
    monthlyAverage,
    currentMonthTotal,
    previousMonthTotal,
    momDelta,
    momPercent
  };
}
