import {
  buildCalendarWeeks,
  getTodayUtcDate,
  normalizeCalendarDays
} from "./calendar.utils.mjs";
import {
  calculateBestDay,
  calculateCurrentStreak,
  calculateLongestStreak,
  calculateMonthlyAnalytics,
  calculateMostProductiveWeekday
} from "./streak.utils.mjs";

/**
 * Process raw GitHub contribution data into complete streak and monthly analytics.
 */
export function processStreakData(rawData = {}, options = {}) {
  const today = options.today || getTodayUtcDate();
  const days = normalizeCalendarDays(rawData, today);
  const weeks = buildCalendarWeeks(days, today);

  const sumFromDays = days.reduce((s, d) => s + d.count, 0);
  const totalContributions = days.length
    ? sumFromDays
    : Math.max(0, Number(rawData?.totalContributions || 0) || 0);

  const activeDays = days.filter(d => d.count > 0).length;
  const totalDays = days.length;
  const dailyAverage = totalDays > 0
    ? Number((totalContributions / totalDays).toFixed(2))
    : 0;

  const currentStreak = calculateCurrentStreak(days, today);
  const longestStreak = calculateLongestStreak(days);
  const mostProductiveDay = calculateBestDay(days);
  const mostProductiveWeekday = calculateMostProductiveWeekday(days);
  const monthly = calculateMonthlyAnalytics(days, today);

  return {
    today,
    fetchedAt: rawData?.fetchedAt || null,
    isSample: Boolean(rawData?.sample),
    totalContributions,
    currentStreak,
    longestStreak,
    activeDays,
    totalDays,
    dailyAverage,
    mostProductiveDay,
    mostProductiveWeekday,
    monthly,
    weeks
  };
}
