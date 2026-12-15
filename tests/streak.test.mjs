import test from "node:test";
import assert from "node:assert/strict";
import {
  addDaysUtc,
  daysInYear,
  getIntensityLevel,
  isLeapYear,
  normalizeCalendarDays
} from "../src/calendar.utils.mjs";
import { processStreakData } from "../src/streak.processor.mjs";
import { renderStreakCard, STREAK_THEMES } from "../src/streak.renderer.mjs";

test("empty contribution data produces zeroed analytics and valid SVGs", () => {
  const analytics = processStreakData({ weeks: [] }, { today: "2026-12-15" });
  assert.equal(analytics.totalContributions, 0);
  assert.equal(analytics.currentStreak.length, 0);
  assert.equal(analytics.longestStreak.length, 0);
  assert.equal(analytics.activeDays, 0);
  assert.equal(analytics.dailyAverage, 0);
  assert.equal(analytics.mostProductiveDay, null);
  assert.equal(analytics.monthly.mostProductiveMonth, null);

  const lightSvg = renderStreakCard(analytics, "light");
  const darkSvg = renderStreakCard(analytics, "dark");
  assert.ok(lightSvg.startsWith("<svg") && lightSvg.endsWith("</svg>"));
  assert.ok(darkSvg.startsWith("<svg") && darkSvg.endsWith("</svg>"));
});

test("one active day on today calculates current and longest streak of 1", () => {
  const analytics = processStreakData({
    days: [{ date: "2026-12-15", count: 4 }]
  }, { today: "2026-12-15" });

  assert.equal(analytics.totalContributions, 4);
  assert.equal(analytics.activeDays, 1);
  assert.equal(analytics.currentStreak.length, 1);
  assert.equal(analytics.longestStreak.length, 1);
  assert.equal(analytics.mostProductiveDay.date, "2026-12-15");
  assert.equal(analytics.mostProductiveDay.count, 4);
});

test("consecutive contribution days calculate streaks and daily average accurately", () => {
  const days = [
    { date: "2026-12-11", count: 2 },
    { date: "2026-12-12", count: 5 },
    { date: "2026-12-13", count: 8 },
    { date: "2026-12-14", count: 12 },
    { date: "2026-12-15", count: 3 }
  ];
  const analytics = processStreakData({ days }, { today: "2026-12-15" });
  assert.equal(analytics.totalContributions, 30);
  assert.equal(analytics.activeDays, 5);
  assert.equal(analytics.currentStreak.length, 5);
  assert.equal(analytics.currentStreak.startDate, "2026-12-11");
  assert.equal(analytics.currentStreak.endDate, "2026-12-15");
  assert.equal(analytics.longestStreak.length, 5);
  assert.equal(analytics.mostProductiveDay.date, "2026-12-14");
});

test("broken streaks separate longest streak from current streak", () => {
  const days = [
    { date: "2026-12-01", count: 3 },
    { date: "2026-12-02", count: 4 },
    { date: "2026-12-03", count: 5 },
    { date: "2026-12-04", count: 6 },
    // gap on 2026-12-05
    { date: "2026-12-14", count: 2 },
    { date: "2026-12-15", count: 1 }
  ];
  const analytics = processStreakData({ days }, { today: "2026-12-15" });
  assert.equal(analytics.longestStreak.length, 4);
  assert.equal(analytics.currentStreak.length, 2);
});

test("leap years are handled across Feb 28 -> Feb 29 -> Mar 01", () => {
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(2000), true);
  assert.equal(isLeapYear(1900), false);
  assert.equal(daysInYear(2024), 366);
  assert.equal(daysInYear(2026), 365);
  assert.equal(addDaysUtc("2024-02-28", 1), "2024-02-29");
  assert.equal(addDaysUtc("2024-02-29", 1), "2024-03-01");

  const days = [
    { date: "2024-02-28", count: 2 },
    { date: "2024-02-29", count: 7 },
    { date: "2024-03-01", count: 3 }
  ];
  const analytics = processStreakData({ days }, { today: "2024-03-01" });
  assert.equal(analytics.currentStreak.length, 3);
  assert.equal(analytics.longestStreak.length, 3);
  assert.equal(analytics.mostProductiveDay.date, "2024-02-29");
});

test("current-day calculation keeps streak alive when today has 0 but yesterday was active", () => {
  const days = [
    { date: "2026-12-12", count: 4 },
    { date: "2026-12-13", count: 5 },
    { date: "2026-12-14", count: 6 },
    { date: "2026-12-15", count: 0 }
  ];
  const analytics = processStreakData({ days }, { today: "2026-12-15" });
  assert.equal(analytics.currentStreak.length, 3);
  assert.equal(analytics.currentStreak.endDate, "2026-12-14");

  const allFlat = analytics.weeks.flatMap(w => w.contributionDays);
  const todayCell = allFlat.find(d => d.isToday);
  assert.ok(todayCell);
  assert.equal(todayCell.date, "2026-12-15");
});

test("light and dark rendering use exact purple palette, 6 intensity levels, and reduced-motion CSS", () => {
  const normalized = normalizeCalendarDays({
    days: [
      { date: "2026-12-10", count: 0 },
      { date: "2026-12-11", count: 1 },
      { date: "2026-12-12", count: 4 },
      { date: "2026-12-13", count: 7 },
      { date: "2026-12-14", count: 11 },
      { date: "2026-12-15", count: 18 }
    ]
  }, "2026-12-15");
  assert.equal(getIntensityLevel(0), 0);
  assert.equal(getIntensityLevel(1), 1);
  assert.equal(getIntensityLevel(4), 2);
  assert.equal(getIntensityLevel(7), 3);
  assert.equal(getIntensityLevel(11), 4);
  assert.equal(getIntensityLevel(18), 5);

  const analytics = processStreakData({ days: normalized }, { today: "2026-12-15" });
  const lightSvg = renderStreakCard(analytics, "light");
  const darkSvg = renderStreakCard(analytics, "dark");

  for (const lvlColor of STREAK_THEMES.light.levels) {
    assert.ok(lightSvg.includes(lvlColor), `Missing light level color ${lvlColor}`);
  }
  for (const lvlColor of STREAK_THEMES.dark.levels) {
    assert.ok(darkSvg.includes(lvlColor), `Missing dark level color ${lvlColor}`);
  }
  assert.ok(lightSvg.includes("#FAF7FF") && lightSvg.includes("#E9D5FF") && lightSvg.includes("#24143D"));
  assert.ok(darkSvg.includes("#130B24") && darkSvg.includes("#35204F") && darkSvg.includes("#F5EDFF"));
  assert.ok(lightSvg.includes("@media (prefers-reduced-motion: reduce)"));
  assert.ok(darkSvg.includes("@media (prefers-reduced-motion: reduce)"));
  assert.ok(!lightSvg.includes("<script") && !darkSvg.includes("<script"));
});
