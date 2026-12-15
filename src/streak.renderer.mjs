import { MONTH_NAMES } from "./calendar.utils.mjs";

export const STREAK_THEMES = {
  light: {
    primary: "#7C3AED",
    secondary: "#A78BFA",
    accent: "#9333EA",
    bg: "#FAF7FF",
    card: "#F3ECFA",
    border: "#E9D5FF",
    text: "#24143D",
    muted: "#8B7A9E",
    todayRing: "#5B21B6",
    levels: ["#F3E8FF", "#DDD6FE", "#C4B5FD", "#A78BFA", "#7C3AED", "#5B21B6"]
  },
  dark: {
    primary: "#7C3AED",
    secondary: "#A78BFA",
    accent: "#9333EA",
    bg: "#130B24",
    card: "#1B1133",
    border: "#35204F",
    text: "#F5EDFF",
    muted: "#8B7A9E",
    todayRing: "#F5EDFF",
    levels: ["#241536", "#3B2160", "#5B2E91", "#7C3AED", "#A78BFA", "#C4B5FD"]
  }
};

const esc = s => String(s ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function formatShortDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "—";
  const [y, m, d] = dateStr.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
}

function buildCss() {
  return `
  text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}
  .mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
  .rise{opacity:0;animation:cardRise .7s cubic-bezier(.22,1,.36,1) forwards}
  .barGrow{transform-box:fill-box;transform-origin:bottom center;transform:scaleY(0);animation:barUp 1s cubic-bezier(.16,1,.3,1) forwards}
  .sq{transform-box:fill-box;transform-origin:center;opacity:0;animation:sqCycle 14s cubic-bezier(.22,1,.36,1) infinite}
  .pulseDot{transform-box:fill-box;transform-origin:center;animation:dotPulse 3s ease-in-out infinite}
  .scan{animation:scanSweep 6.5s cubic-bezier(.4,0,.2,1) infinite}
  @keyframes cardRise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
  @keyframes barUp{from{transform:scaleY(0)}to{transform:scaleY(1)}}
  @keyframes sqCycle{
    0%{opacity:0;transform:scale(.35)}
    8%,84%{opacity:1;transform:scale(1)}
    94%,100%{opacity:.12;transform:scale(.65)}
  }
  @keyframes dotPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(1.25)}}
  @keyframes scanSweep{0%{transform:translateX(-140px);opacity:0}12%{opacity:.28}88%{opacity:.28}100%{transform:translateX(1280px);opacity:0}}
  @media (prefers-reduced-motion: reduce){
    .rise,.barGrow,.sq,.pulseDot,.scan{animation:none !important;opacity:1 !important;transform:none !important}
  }`;
}

function renderMetricCards(analytics, c) {
  const bestDaySub = analytics.mostProductiveDay
    ? formatShortDate(analytics.mostProductiveDay.date)
    : "No activity yet";
  const currentSub = analytics.currentStreak.length > 0
    ? `${formatShortDate(analytics.currentStreak.startDate)} – ${formatShortDate(analytics.currentStreak.endDate)}`
    : "Start today";
  const longestSub = analytics.longestStreak.length > 0
    ? `${formatShortDate(analytics.longestStreak.startDate)}`
    : "No streak yet";

  const cards = [
    {
      label: "Total Contributions",
      value: String(analytics.totalContributions),
      sub: `${analytics.totalDays || 365}-day window`,
      highlight: true
    },
    {
      label: "Current Streak",
      value: `${analytics.currentStreak.length}d`,
      sub: currentSub.slice(0, 22),
      highlight: analytics.currentStreak.length > 0
    },
    {
      label: "Longest Streak",
      value: `${analytics.longestStreak.length}d`,
      sub: longestSub
    },
    {
      label: "Active Days",
      value: String(analytics.activeDays),
      sub: analytics.totalDays ? `${Math.round((analytics.activeDays / analytics.totalDays) * 100)}% of year` : "0% of year"
    },
    {
      label: "Daily Average",
      value: String(analytics.dailyAverage),
      sub: "commits / day"
    },
    {
      label: "Most Productive Day",
      value: analytics.mostProductiveDay ? String(analytics.mostProductiveDay.count) : "0",
      sub: bestDaySub
    }
  ];

  return cards.map((m, i) => {
    const x = 32 + i * 204;
    return `<g class="rise" style="animation-delay:${(0.05 * i).toFixed(2)}s">
  <rect x="${x}" y="68" width="192" height="86" rx="13" fill="${c.card}" stroke="${c.border}"/>
  <rect x="${x}" y="68" width="192" height="3" rx="1.5" fill="${m.highlight ? c.primary : c.secondary}" opacity="${m.highlight ? "1" : "0.45"}"/>
  <text x="${x + 14}" y="92" fill="${c.muted}" font-size="12" font-weight="600">${esc(m.label)}</text>
  <text x="${x + 14}" y="124" fill="${m.highlight ? c.secondary : c.text}" font-size="26" font-weight="700">${esc(m.value)}</text>
  <text x="${x + 14}" y="143" fill="${c.muted}" font-size="11">${esc(m.sub)}</text>
 </g>`;
  }).join("");
}

function renderCalendarSection(analytics, theme, c) {
  const weeks = analytics.weeks || [];
  const boxX = 32, boxY = 170, boxW = 1216, boxH = 212;
  const x0 = 84, y0 = 204, pitch = 21.4, size = 15.5;

  let content = "";
  if (!weeks.length) {
    content = `<text x="640" y="282" text-anchor="middle" fill="${c.muted}" font-size="15">No contribution data available for this period.</text>`;
  } else {
    let lastLabelX = -100;
    let monthLabels = "";
    weeks.forEach((w, wi) => {
      const firstValid = w.contributionDays.find(d => !d.isFuture) || w.contributionDays[0];
      if (!firstValid) return;
      const m = Number(firstValid.date.slice(5, 7)) - 1;
      const dayNum = Number(firstValid.date.slice(8, 10));
      const x = x0 + wi * pitch;
      if (wi === 0 || (dayNum <= 7 && x - lastLabelX >= 48)) {
        monthLabels += `<text x="${x.toFixed(1)}" y="${y0 - 10}" fill="${c.muted}" font-size="11" font-weight="600">${MONTH_NAMES[m]}</text>`;
        lastLabelX = x;
      }
    });

    const weekdayLabels = [1, 3, 5].map(d => {
      const label = d === 1 ? "Mon" : d === 3 ? "Wed" : "Fri";
      return `<text x="46" y="${(y0 + d * pitch + 12).toFixed(1)}" fill="${c.muted}" font-size="11">${label}</text>`;
    }).join("");

    const squares = weeks.map((w, wi) => w.contributionDays.map((d, di) => {
      if (d.isFuture) return "";
      const cx = (x0 + wi * pitch).toFixed(1);
      const cy = (y0 + di * pitch).toFixed(1);
      const fill = c.levels[d.level] || c.levels[0];
      const delay = (wi * 0.022 + di * 0.016).toFixed(2);
      const glow = d.level >= 4 ? ` filter="url(#purpleGlow-${theme})"` : "";
      const todayRing = d.isToday
        ? `<rect x="${(Number(cx) - 1.5).toFixed(1)}" y="${(Number(cy) - 1.5).toFixed(1)}" width="${size + 3}" height="${size + 3}" rx="4.5" fill="none" stroke="${c.todayRing}" stroke-width="2"/>`
        : "";
      return `<rect class="sq" style="animation-delay:${delay}s" x="${cx}" y="${cy}" width="${size}" height="${size}" rx="3.5" fill="${fill}"${glow}><title>${esc(d.date)}: ${d.count} contributions</title></rect>${todayRing}`;
    }).join("")).join("");

    const legendX = boxX + boxW - 210;
    const legendY = y0 + 7 * pitch + 10;
    const legend = `<text x="${legendX}" y="${legendY + 11}" fill="${c.muted}" font-size="11">Less</text>`
      + c.levels.map((col, idx) => `<rect x="${legendX + 32 + idx * 19}" y="${legendY}" width="13" height="13" rx="3" fill="${col}"/>`).join("")
      + `<text x="${legendX + 150}" y="${legendY + 11}" fill="${c.muted}" font-size="11">More</text>`;

    const todayLegend = `<rect x="${x0}" y="${legendY}" width="13" height="13" rx="3" fill="none" stroke="${c.todayRing}" stroke-width="2"/><text x="${x0 + 20}" y="${legendY + 11}" fill="${c.muted}" font-size="11">Today (${esc(analytics.today)})</text>`;

    content = `${monthLabels}${weekdayLabels}${squares}${todayLegend}${legend}`;
  }

  return `<rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="16" fill="${c.card}" stroke="${c.border}"/>${content}`;
}

function renderMonthlySection(analytics, c) {
  const { months, mostProductiveMonth, monthlyAverage, currentMonthTotal, previousMonthTotal, momDelta, momPercent } = analytics.monthly;
  const leftX = 32, leftY = 398, leftW = 750, leftH = 136;
  const rightX = 798, rightY = 398, rightW = 450, rightH = 136;

  const maxTotal = Math.max(1, ...months.map(m => m.total));
  const chartBaseY = leftY + 102;
  const maxBarH = 56;
  const barGap = months.length ? Math.floor((leftW - 56) / Math.max(1, months.length)) : 56;
  const barW = Math.min(34, Math.max(16, barGap - 14));

  const bars = months.map((m, i) => {
    const h = m.total > 0 ? Math.max(6, Math.round((m.total / maxTotal) * maxBarH)) : 4;
    const bx = leftX + 28 + i * barGap;
    const by = chartBaseY - h;
    const isBest = mostProductiveMonth && mostProductiveMonth.key === m.key;
    const fill = m.total === 0 ? c.levels[0] : (isBest ? c.primary : c.secondary);
    return `<g>
   <rect class="barGrow" style="animation-delay:${(0.15 + i * 0.04).toFixed(2)}s" x="${bx}" y="${by}" width="${barW}" height="${h}" rx="4" fill="${fill}"/>
   <text x="${bx + barW / 2}" y="${chartBaseY + 16}" text-anchor="middle" fill="${c.muted}" font-size="10">${esc(m.label)}</text>
  </g>`;
  }).join("");

  const bestMonthText = mostProductiveMonth
    ? `${mostProductiveMonth.label} ${mostProductiveMonth.year} · ${mostProductiveMonth.total}`
    : "No activity yet";
  const sign = momDelta > 0 ? "+" : "";
  const pctStr = momPercent !== null ? ` (${sign}${momPercent}%)` : "";
  const momText = `${sign}${momDelta}${pctStr} vs prev (${previousMonthTotal} → ${currentMonthTotal})`;

  return `
 <rect x="${leftX}" y="${leftY}" width="${leftW}" height="${leftH}" rx="16" fill="${c.card}" stroke="${c.border}"/>
 <text x="${leftX + 22}" y="${leftY + 26}" fill="${c.text}" font-size="14" font-weight="700">Monthly Contributions</text>
 <text class="mono" x="${leftX + leftW - 22}" y="${leftY + 26}" text-anchor="end" fill="${c.muted}" font-size="11">Avg ${monthlyAverage}/mo</text>
 ${bars || `<text x="${leftX + 22}" y="${leftY + 76}" fill="${c.muted}" font-size="13">No monthly totals available.</text>`}
 <rect x="${rightX}" y="${rightY}" width="${rightW}" height="${rightH}" rx="16" fill="${c.card}" stroke="${c.border}"/>
 <text x="${rightX + 22}" y="${rightY + 26}" fill="${c.text}" font-size="14" font-weight="700">Monthly Insights</text>
 <text x="${rightX + 22}" y="${rightY + 54}" fill="${c.muted}" font-size="12">Most Productive Month</text>
 <text x="${rightX + rightW - 22}" y="${rightY + 54}" text-anchor="end" fill="${c.secondary}" font-size="13" font-weight="700">${esc(bestMonthText)}</text>
 <text x="${rightX + 22}" y="${rightY + 84}" fill="${c.muted}" font-size="12">Monthly Average</text>
 <text x="${rightX + rightW - 22}" y="${rightY + 84}" text-anchor="end" fill="${c.text}" font-size="13" font-weight="700">${monthlyAverage} contributions</text>
 <text x="${rightX + 22}" y="${rightY + 114}" fill="${c.muted}" font-size="12">Month-over-Month</text>
 <text x="${rightX + rightW - 22}" y="${rightY + 114}" text-anchor="end" fill="${momDelta >= 0 ? c.secondary : c.muted}" font-size="13" font-weight="700">${esc(momText)}</text>`;
}

/**
 * Render the premium purple developer analytics Streak SVG card for a given theme ("light" | "dark").
 */
export function renderStreakCard(analytics, theme = "dark") {
  const c = STREAK_THEMES[theme] || STREAK_THEMES.dark;
  const w = 1280;
  const h = 560;
  const titleId = `streak-title-${theme}`;
  const descId = `streak-desc-${theme}`;
  const sampleBadge = analytics.isSample
    ? `<text class="mono" x="${w - 32}" y="38" text-anchor="end" fill="${c.muted}" font-size="11">SAMPLE DATA</text>`
    : `<text class="mono" x="${w - 32}" y="38" text-anchor="end" fill="${c.muted}" font-size="11">Updated ${esc(analytics.fetchedAt?.slice(0, 10) || analytics.today)}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="${titleId} ${descId}">
 <title id="${titleId}">GitHub Contribution Analytics &amp; Streak (${esc(theme)} theme)</title>
 <desc id="${descId}">${analytics.totalContributions} total contributions, ${analytics.currentStreak.length}-day current streak, ${analytics.longestStreak.length}-day longest streak, ${analytics.activeDays} active days.</desc>
 <defs>
  <linearGradient id="scanGrad-${theme}" x1="0" y1="0" x2="1" y2="0">
   <stop offset="0%" stop-color="${c.primary}" stop-opacity="0"/>
   <stop offset="50%" stop-color="${c.accent}" stop-opacity="0.14"/>
   <stop offset="100%" stop-color="${c.primary}" stop-opacity="0"/>
  </linearGradient>
  <filter id="purpleGlow-${theme}" x="-35%" y="-35%" width="170%" height="170%">
   <feDropShadow dx="0" dy="0" stdDeviation="2.2" flood-color="${c.accent}" flood-opacity="0.55"/>
  </filter>
  <clipPath id="streakClip-${theme}"><rect width="${w}" height="${h}" rx="22"/></clipPath>
 </defs>
 <rect width="100%" height="100%" rx="22" fill="${c.bg}" stroke="${c.border}"/>
 <style>${buildCss()}</style>
 <g clip-path="url(#streakClip-${theme})">
  <rect class="scan" x="0" y="0" width="140" height="${h}" fill="url(#scanGrad-${theme})"/>
  <circle class="pulseDot" cx="42" cy="40" r="5" fill="${c.primary}"/>
  <text x="58" y="47" fill="${c.text}" font-size="22" font-weight="700">Contribution Analytics &amp; Streak</text>
  ${sampleBadge}
  ${renderMetricCards(analytics, c)}
  ${renderCalendarSection(analytics, theme, c)}
  ${renderMonthlySection(analytics, c)}
 </g>
</svg>`;
}
