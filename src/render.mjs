import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(await fs.readFile(path.join(here, "config/config.json"), "utf8"));
let data;
try { data = JSON.parse(await fs.readFile(path.join(here, "data/github.json"), "utf8")); }
catch { data = { sample: true, username: config.username, followers: 0, publicRepos: 0, stars: 0, commits: 0, pullRequests: 0, issues: 0, totalContributions: 0, languages: [], weeks: [] }; }

const GRID = 40;
let avatarPixels = [];
for (const rel of ["../assets/avatar.jpg", "../assets/avatar-pixel.png"]) {
  try {
    const raw = await sharp(path.resolve(here, rel))
      .resize(GRID, GRID, { fit: "cover" })
      .greyscale()
      .normalise()
      .raw()
      .toBuffer();
    avatarPixels = Array.from(raw);
    break;
  } catch {}
}
if (!avatarPixels.length) console.warn("Avatar image not found; header will use the square motif.");

const out = path.resolve(here, "../generated/cards");
await fs.mkdir(out, { recursive: true });
const esc = s => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const colors = {
  dark: {
    bg: "#0D0814", card: "#150E20", border: "#2B1E3D", text: "#F6F1FB", muted: "#A395B5",
    empty: "#1D132B", mid: "#6D28D9", accent: "#A855F7",
    heat: ["#1D132B", "#4C1D95", "#6D28D9", "#9333EA", "#C084FC"]
  },
  light: {
    bg: "#FAF7FD", card: "#F3ECFA", border: "#DFD1EE", text: "#180E24", muted: "#6D5A82",
    empty: "#EAE0F5", mid: "#C084FC", accent: "#7C3AED",
    heat: ["#EAE0F5", "#D8B4FE", "#A855F7", "#7C3AED", "#5B21B6"]
  }
};

const sharedCss = `
  text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}
  .mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
  .rise{opacity:0;animation:gsapRise .75s cubic-bezier(.22,1,.36,1) forwards}
  .slideL{opacity:0;animation:gsapSlideL .7s cubic-bezier(.22,1,.36,1) forwards}
  .popIn{opacity:0;transform-box:fill-box;transform-origin:center;animation:gsapBack .65s cubic-bezier(.34,1.56,.64,1) forwards}
  .barGrow{transform-box:fill-box;transform-origin:left center;transform:scaleX(0);animation:gsapBar 1.1s cubic-bezier(.16,1,.3,1) forwards}
  .pulse{transform-box:fill-box;transform-origin:center;animation:softPulse 3.2s ease-in-out infinite}
  .tile{transform-box:fill-box;transform-origin:center;animation:tileWave 6s ease-in-out infinite}
  .px{transform-box:fill-box;transform-origin:center;animation:pxWave 4.5s ease-in-out infinite}
  .hcell{transform-box:fill-box;transform-origin:center;opacity:0;animation:heatIn .55s cubic-bezier(.34,1.56,.64,1) forwards}
  .hhot{transform-box:fill-box;transform-origin:center;animation:heatIn .55s cubic-bezier(.34,1.56,.64,1) forwards, hotGlow 3.6s ease-in-out infinite}
  .scan{animation:scanSweep 5.5s cubic-bezier(.4,0,.2,1) infinite}
  .blink{animation:cursorBlink 1s steps(2,start) infinite}
  @keyframes gsapRise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
  @keyframes gsapSlideL{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:translateX(0)}}
  @keyframes gsapBack{from{opacity:0;transform:scale(.82)}to{opacity:1;transform:scale(1)}}
  @keyframes gsapBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
  @keyframes softPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.55;transform:scale(1.22)}}
  @keyframes tileWave{0%,100%{opacity:.35;transform:scale(.85)}50%{opacity:1;transform:scale(1)}}
  @keyframes pxWave{0%,45%,75%,100%{opacity:1;transform:scale(1)}60%{opacity:.52;transform:scale(.74)}}
  @keyframes heatIn{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}
  @keyframes hotGlow{0%,100%{filter:brightness(1)}50%{filter:brightness(1.25)}}
  @keyframes scanSweep{0%{transform:translateX(-120px);opacity:0}15%{opacity:.35}85%{opacity:.35}100%{transform:translateX(1280px);opacity:0}}
  @keyframes cursorBlink{to{opacity:0}}
`;

function svg(title, body, theme, w = 1280, h = 260) {
  const c = colors[theme];
  const sample = data.sample ? `<text class="mono" x="${w - 28}" y="34" text-anchor="end" fill="${c.muted}" font-size="12">SAMPLE DATA</text>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
 <defs>
  <linearGradient id="scanGrad-${theme}" x1="0" y1="0" x2="1" y2="0">
   <stop offset="0%" stop-color="${c.accent}" stop-opacity="0"/>
   <stop offset="50%" stop-color="${c.accent}" stop-opacity="0.14"/>
   <stop offset="100%" stop-color="${c.accent}" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="cardClip-${theme}-${w}-${h}"><rect width="${w}" height="${h}" rx="22"/></clipPath>
 </defs>
 <rect width="100%" height="100%" rx="22" fill="${c.bg}" stroke="${c.border}"/>
 <style>${sharedCss}</style>
 <g clip-path="url(#cardClip-${theme}-${w}-${h})">
  <rect class="scan" x="0" y="0" width="120" height="${h}" fill="url(#scanGrad-${theme})"/>
  <circle class="pulse" cx="38" cy="40" r="4" fill="${c.accent}"/>
  <text class="slideL" x="52" y="47" fill="${c.text}" font-size="22" font-weight="700">${esc(title)}</text>${sample}${body}
 </g>
</svg>`;
}

function save(name, body, w, h) {
  for (const theme of ["dark", "light"]) {
    const c = colors[theme];
    const markup = svg(name, body(theme, c), theme, w, h);
    fs.writeFile(path.join(out, `${name.toLowerCase().replaceAll(" ", "-")}-${theme}.svg`), markup);
  }
}

function avatarMosaic(theme, c) {
  if (!avatarPixels.length) return "";
  const ramp = theme === "dark"
    ? ["#1D132B", "#3B1566", "#5B21B6", "#7C3AED", "#A855F7", "#D8B4FE"]
    : ["#3B0764", "#5B21B6", "#7C3AED", "#9333EA", "#C084FC", "#EAE0F5"];
  const cells = avatarPixels.map((v, idx) => {
    const gx = idx % GRID, gy = Math.floor(idx / GRID);
    const fill = ramp[Math.min(ramp.length - 1, Math.floor((v / 256) * ramp.length))];
    const delay = ((gx + gy) * 0.035).toFixed(2);
    return `<rect class="px" style="animation-delay:${delay}s" x="${34 + gx * 5}" y="${62 + gy * 5}" width="4" height="4" rx="1" fill="${fill}"/>`;
  }).join("");
  return `<rect class="popIn" x="28" y="56" width="211" height="211" rx="14" fill="${c.card}" stroke="${c.border}"/>${cells}`;
}

function computeStreaks(weeks) {
  const days = (weeks || []).flatMap(w => w.contributionDays || []);
  let longest = 0, run = 0, activeDays = 0;
  for (const d of days) {
    if (d.contributionCount > 0) { run++; activeDays++; if (run > longest) longest = run; }
    else run = 0;
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) current++;
    else if (i < days.length - 1) break;
  }
  return { current, longest, activeDays };
}

function renderHeatmap(weeks, c) {
  const list = (weeks || []).slice(-53);
  if (!list.length) return `<text x="36" y="210" fill="${c.muted}" font-size="15">Contribution calendar will populate on next fetch.</text>`;
  const x0 = 78, y0 = 166, pitch = 21, size = 16;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let lastLabelX = -100, monthSvg = "";
  list.forEach((w, wi) => {
    const first = w.contributionDays?.[0]?.date;
    if (!first) return;
    const m = Number(first.slice(5, 7)) - 1;
    const x = x0 + wi * pitch;
    if (wi === 0 || (Number(first.slice(8, 10)) <= 7 && x - lastLabelX >= 48)) {
      monthSvg += `<text class="rise" style="animation-delay:${(wi * 0.012).toFixed(2)}s" x="${x}" y="${y0 - 12}" fill="${c.muted}" font-size="12">${months[m]}</text>`;
      lastLabelX = x;
    }
  });
  const dayLabels = [1, 3, 5].map(d => {
    const label = d === 1 ? "Mon" : d === 3 ? "Wed" : "Fri";
    return `<text x="36" y="${y0 + d * pitch + 12}" fill="${c.muted}" font-size="12">${label}</text>`;
  }).join("");

  const cells = list.map((w, wi) => (w.contributionDays || []).slice(0, 7).map((d, di) => {
    const cnt = d.contributionCount || 0;
    const lvl = cnt === 0 ? 0 : cnt <= 2 ? 1 : cnt <= 5 ? 2 : cnt <= 9 ? 3 : 4;
    const delay = (0.15 + wi * 0.016 + di * 0.025).toFixed(2);
    const cls = lvl >= 3 ? "hhot" : "hcell";
    const glowDelay = ((wi * 0.09 + di * 0.2) % 3.6).toFixed(2);
    const style = lvl >= 3 ? `animation-delay:${delay}s, ${glowDelay}s` : `animation-delay:${delay}s`;
    return `<rect class="${cls}" style="${style}" x="${x0 + wi * pitch}" y="${y0 + di * pitch}" width="${size}" height="${size}" rx="4" fill="${c.heat[lvl]}"/>`;
  }).join("")).join("");

  const legendX = x0 + list.length * pitch - 150;
  const legendY = y0 + 7 * pitch + 16;
  const legend = `<text x="${legendX}" y="${legendY + 12}" fill="${c.muted}" font-size="12">Less</text>`
    + c.heat.map((col, i) => `<rect x="${legendX + 34 + i * 20}" y="${legendY}" width="14" height="14" rx="3" fill="${col}"/>`).join("")
    + `<text x="${legendX + 140}" y="${legendY + 12}" fill="${c.muted}" font-size="12">More</text>`;

  return `${monthSvg}${dayLabels}${cells}${legend}`;
}

save("Header", (t, c) => `${avatarMosaic(t, c)}
 <text class="rise" style="animation-delay:.08s" x="280" y="106" fill="${c.text}" font-size="46" font-weight="700">${esc(config.name)}</text>
 <text class="rise" style="animation-delay:.18s" x="282" y="148" fill="${c.muted}" font-size="21">${esc(config.role)} · ${esc(config.location)}</text>
 <text class="rise" style="animation-delay:.28s" x="282" y="188" fill="${c.text}" font-size="17">${esc(config.bio || "")}</text>
 <rect class="popIn" style="animation-delay:.36s" x="282" y="210" width="160" height="32" rx="8" fill="${c.card}" stroke="${c.border}"/>
 <text class="mono rise" style="animation-delay:.4s" x="362" y="231" text-anchor="middle" fill="${c.accent}" font-size="14" font-weight="700">@${esc(data.username)}</text>
 ${Array.from({ length: 100 }, (_, i) => `<rect class="tile" style="animation-delay:${((i % 20) * 0.14 + Math.floor(i / 20) * 0.18).toFixed(2)}s" x="${895 + (i % 20) * 17}" y="${78 + Math.floor(i / 20) * 17}" width="11" height="11" rx="3" fill="${i % 5 === 0 ? c.accent : i % 3 === 0 ? c.mid : c.empty}"/>`).join("")}`, 1280, 285);

save("About", (t, c) => config.about.map((line, i) => `
 <rect class="slideL" style="animation-delay:${(0.08 * i).toFixed(2)}s" x="34" y="${74 + i * 44}" width="1212" height="34" rx="9" fill="${c.card}" stroke="${c.border}"/>
 <circle class="pulse" style="animation-delay:${(0.3 * i).toFixed(2)}s" cx="54" cy="${91 + i * 44}" r="5" fill="${c.accent}"/>
 <text class="rise" style="animation-delay:${(0.1 + 0.08 * i).toFixed(2)}s" x="74" y="${97 + i * 44}" fill="${c.text}" font-size="17">${esc(line)}</text>`).join(""), 1280, 265);

save("Stack", (t, c) => config.stack.slice(0, 16).map((s, i) => `
 <g class="popIn" style="animation-delay:${(0.04 * i).toFixed(2)}s">
  <rect x="${34 + (i % 8) * 151}" y="${76 + Math.floor(i / 8) * 76}" width="136" height="56" rx="11" fill="${c.card}" stroke="${c.border}"/>
  <rect x="${34 + (i % 8) * 151}" y="${76 + Math.floor(i / 8) * 76}" width="4" height="56" rx="2" fill="${c.accent}"/>
  <text x="${104 + (i % 8) * 151}" y="${110 + Math.floor(i / 8) * 76}" text-anchor="middle" fill="${c.text}" font-size="15" font-weight="600">${esc(s)}</text>
 </g>`).join(""), 1280, 250);

save("Stats", (t, c) => [
  { label: "Commits", value: data.commits },
  { label: "Pull requests", value: data.pullRequests },
  { label: "Issues", value: data.issues },
  { label: "Stars", value: data.stars },
  { label: "Repositories", value: data.publicRepos }
].map((x, i) => `
 <g class="rise" style="animation-delay:${(0.08 * i).toFixed(2)}s">
  <rect x="${30 + i * 246}" y="72" width="228" height="132" rx="14" fill="${c.card}" stroke="${c.border}"/>
  <text x="${50 + i * 246}" y="102" fill="${c.muted}" font-size="15">${x.label}</text>
  <text x="${50 + i * 246}" y="156" fill="${c.text}" font-size="40" font-weight="700">${x.value ?? 0}</text>
  <rect x="${50 + i * 246}" y="176" width="188" height="8" rx="4" fill="${c.empty}"/>
  <rect class="barGrow" style="animation-delay:${(0.2 + 0.08 * i).toFixed(2)}s" x="${50 + i * 246}" y="176" width="${Math.max(16, Math.min(188, Number(x.value || 0) * 2))}" height="8" rx="4" fill="${c.accent}"/>
 </g>`).join(""), 1280, 230);

save("Languages", (t, c) => (data.languages || []).slice(0, 8).map((l, i) => {
  const xx = 34 + (i % 4) * 304, yy = 84 + Math.floor(i / 4) * 78;
  return `<g class="rise" style="animation-delay:${(0.07 * i).toFixed(2)}s">
   <text x="${xx}" y="${yy}" fill="${c.text}" font-size="16" font-weight="600">${esc(l.name)}</text>
   <text class="mono" x="${xx + 260}" y="${yy}" text-anchor="end" fill="${c.accent}" font-size="14">${l.percent}%</text>
   <rect x="${xx}" y="${yy + 12}" width="260" height="12" rx="6" fill="${c.empty}"/>
   <rect class="barGrow" style="animation-delay:${(0.18 + 0.07 * i).toFixed(2)}s" x="${xx}" y="${yy + 12}" width="${Math.max(4, 260 * l.percent / 100)}" height="12" rx="6" fill="${c.accent}"/>
  </g>`;
}).join(""), 1280, 245);

save("Streak", (t, c) => {
  const { current, longest, activeDays } = computeStreaks(data.weeks);
  const pills = [
    { label: "Total Contributions", value: data.totalContributions || 0 },
    { label: "Current Streak", value: `${current}d` },
    { label: "Longest Streak", value: `${longest}d` },
    { label: "Active Days", value: activeDays }
  ].map((p, i) => `
   <g class="popIn" style="animation-delay:${(0.06 * i).toFixed(2)}s">
    <rect x="${34 + i * 304}" y="68" width="286" height="64" rx="12" fill="${c.card}" stroke="${c.border}"/>
    <text x="${52 + i * 304}" y="92" fill="${c.muted}" font-size="13">${p.label}</text>
    <text x="${52 + i * 304}" y="120" fill="${i === 0 ? c.accent : c.text}" font-size="24" font-weight="700">${p.value}</text>
   </g>`).join("");
  return `${pills}${renderHeatmap(data.weeks, c)}`;
}, 1280, 355);

save("Projects", (t, c) => config.projects.slice(0, 4).map((p, i) => {
  const x = 30 + (i % 2) * 615, y = 74 + Math.floor(i / 2) * 108;
  return `<a href="${esc(p.url)}"><g class="rise" style="animation-delay:${(0.09 * i).toFixed(2)}s">
   <rect x="${x}" y="${y}" width="595" height="90" rx="13" fill="${c.card}" stroke="${c.border}"/>
   <rect x="${x}" y="${y + 18}" width="4" height="54" rx="2" fill="${c.accent}"/>
   <text x="${x + 20}" y="${y + 34}" fill="${c.text}" font-size="20" font-weight="700">${esc(p.name)}</text>
   <text class="mono" x="${x + 575}" y="${y + 32}" text-anchor="end" fill="${c.accent}" font-size="13">${esc(p.language || "")}</text>
   <text x="${x + 20}" y="${y + 62}" fill="${c.muted}" font-size="14">${esc(p.description).slice(0, 72)}</text>
  </g></a>`;
}).join(""), 1280, 300);

save("Links", (t, c) => config.links.map((l, i) => `
 <a href="${esc(l.url)}"><g class="popIn" style="animation-delay:${(0.09 * i).toFixed(2)}s">
  <rect x="${34 + i * 408}" y="82" width="388" height="72" rx="14" fill="${c.card}" stroke="${c.border}"/>
  <circle class="pulse" style="animation-delay:${(0.4 * i).toFixed(2)}s" cx="${64 + i * 408}" cy="118" r="6" fill="${c.accent}"/>
  <text x="${228 + i * 408}" y="124" text-anchor="middle" fill="${c.text}" font-size="18" font-weight="600">${esc(l.label)}</text>
 </g></a>`).join(""), 1280, 200);

save("Footer", (t, c) => `
 <rect class="rise" x="34" y="74" width="1212" height="104" rx="14" fill="${c.card}" stroke="${c.border}"/>
 <text class="mono slideL" style="animation-delay:.1s" x="60" y="114" fill="${c.accent}" font-size="20">$ git push origin main</text>
 <rect class="blink" x="322" y="96" width="10" height="22" rx="2" fill="${c.accent}"/>
 <text class="mono rise" style="animation-delay:.35s" x="60" y="152" fill="${c.text}" font-size="18">Everything up-to-date ✓</text>`, 1280, 210);

const names = ["header", "about", "stack", "stats", "languages", "streak", "projects", "links", "footer"];
const picture = n => `<picture><source media="(prefers-color-scheme: dark)" srcset="generated/cards/${n}-dark.svg"><img src="generated/cards/${n}-light.svg" alt="${n} card" width="100%"></picture>`;
const readme = `<!-- Generated by npm run build. Edit src/config/config.json instead. -->\n# ${config.name}\n\n${names.map(n => picture(n)).join("\n\n")}\n`;
await fs.writeFile(path.resolve(here, "../README.md"), readme);
console.log(`Rendered ${names.length} cards in light and dark themes.`);
