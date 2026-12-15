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
  dark: { bg: "#140A0B", border: "#2E1A1C", text: "#FBF3EC", muted: "#A98F8B", empty: "#24100F", mid: "#9A1218", accent: "#FF5A5E" },
  light: { bg: "#FBF3EC", border: "#EAD3CC", text: "#1E0B0C", muted: "#7A5E5A", empty: "#F1E2DD", mid: "#F08A80", accent: config.accent || "#E1141A" }
};
function svg(title, body, theme, w = 1280, h = 260) {
  const c = colors[theme], sample = data.sample ? `<text x="${w - 28}" y="34" text-anchor="end" fill="${c.muted}" font-size="13">SAMPLE DATA</text>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
 <rect width="100%" height="100%" rx="22" fill="${c.bg}" stroke="${c.border}"/>
 <style>text{font-family:Arial, sans-serif}.tile{animation:pop 12s ease-in-out infinite}.px{transform-box:fill-box;transform-origin:center;animation:pxWave 4.5s ease-in-out infinite}@keyframes pop{0%,8%{opacity:0;transform:translateY(8px)}20%,82%{opacity:1;transform:translateY(0)}95%,100%{opacity:0}}@keyframes pxWave{0%,45%,75%,100%{opacity:1;transform:scale(1)}60%{opacity:.5;transform:scale(.72)}}</style>
 <text x="32" y="48" fill="${c.text}" font-size="24" font-weight="700">${esc(title)}</text>${sample}${body}</svg>`;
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
    ? ["#24100F", "#4A0E12", "#7C1117", "#B21820", "#E12D39", "#FF5A5E"]
    : ["#5A0A0E", "#8A1016", "#B91C1C", "#E1141A", "#F25F5C", "#F1E2DD"];
  const cells = avatarPixels.map((v, idx) => {
    const gx = idx % GRID, gy = Math.floor(idx / GRID);
    const fill = ramp[Math.min(ramp.length - 1, Math.floor((v / 256) * ramp.length))];
    const delay = ((gx + gy) * 0.035).toFixed(2);
    return `<rect class="px" style="animation-delay:${delay}s" x="${34 + gx * 5}" y="${62 + gy * 5}" width="4" height="4" rx="1" fill="${fill}"/>`;
  }).join("");
  return `<rect x="28" y="56" width="211" height="211" rx="14" fill="${c.bg}" stroke="${c.border}"/>${cells}`;
}
save("Header", (t, c) => `${avatarMosaic(t, c)}
 <text x="292" y="105" fill="${c.text}" font-size="48" font-weight="700">${esc(config.name)}</text>
 <text x="294" y="148" fill="${c.muted}" font-size="22">${esc(config.role)} · ${esc(config.location)}</text>
 <text x="294" y="187" fill="${c.text}" font-size="17">${esc(config.bio || "")}</text>
 <text x="294" y="222" fill="${c.accent}" font-size="16">@${esc(data.username)}</text>
 ${Array.from({ length: 100 }, (_, i) => `<rect class="tile" style="animation-delay:${(i % 20) * .035}s" x="${850 + (i % 20) * 17}" y="${80 + Math.floor(i / 20) * 17}" width="11" height="11" rx="3" fill="${i % 5 === 0 ? c.accent : i % 3 === 0 ? c.mid : c.empty}"/>`).join("")}`, 1280, 280);
save("About", (t, c) => config.about.map((line, i) => `<circle cx="48" cy="${94 + i * 42}" r="6" fill="${c.accent}"/><text x="72" y="${101 + i * 42}" fill="${c.text}" font-size="19">${esc(line)}</text>`).join(""), 1280, 250);
save("Stack", (t, c) => config.stack.slice(0, 16).map((s, i) => `<rect x="${34 + (i % 8) * 151}" y="${76 + Math.floor(i / 8) * 75}" width="136" height="54" rx="10" fill="${c.empty}" stroke="${c.border}"/><text x="${102 + (i % 8) * 151}" y="${109 + Math.floor(i / 8) * 75}" text-anchor="middle" fill="${c.text}" font-size="15">${esc(s)}</text>`).join(""), 1280, 250);
save("Stats", (t, c) => [{ label: "Commits", value: data.commits }, { label: "Pull requests", value: data.pullRequests }, { label: "Issues", value: data.issues }, { label: "Stars", value: data.stars }, { label: "Repositories", value: data.publicRepos }].map((x, i) => `<text x="${30 + i * 250}" y="105" fill="${c.muted}" font-size="17">${x.label}</text><text x="${30 + i * 250}" y="164" fill="${c.text}" font-size="42" font-weight="700">${x.value ?? 0}</text><rect x="${30 + i * 250}" y="184" width="${Math.max(12, Math.min(180, Number(x.value || 0) * 2))}" height="9" rx="4" fill="${c.accent}"/>`).join(""), 1280, 230);
save("Languages", (t, c) => { let x = 34, y = 85; return (data.languages || []).slice(0, 8).map((l, i) => { const xx = 34 + (i % 4) * 300, yy = 85 + Math.floor(i / 4) * 75; return `<text x="${xx}" y="${yy}" fill="${c.text}" font-size="17">${esc(l.name)} · ${l.percent}%</text><rect x="${xx}" y="${yy + 14}" width="240" height="12" rx="6" fill="${c.empty}"/><rect x="${xx}" y="${yy + 14}" width="${Math.max(2, 240 * l.percent / 100)}" height="12" rx="6" fill="${c.accent}"/>`; }).join(""); }, 1280, 250);
save("Streak", (t, c) => `<text x="36" y="112" fill="${c.text}" font-size="42" font-weight="700">${data.totalContributions || 0}</text><text x="38" y="145" fill="${c.muted}" font-size="17">contributions in the current calendar year</text><text x="700" y="112" fill="${c.text}" font-size="24">${esc(data.fetchedAt?.slice(0, 10) || "Not fetched")}</text>`, 1280, 210);
save("Projects", (t, c) => config.projects.slice(0, 4).map((p, i) => { const x = 30 + (i % 2) * 615, y = 76 + Math.floor(i / 2) * 105; return `<a href="${esc(p.url)}"><rect x="${x}" y="${y}" width="585" height="86" rx="12" fill="${c.empty}" stroke="${c.border}"/><text x="${x + 18}" y="${y + 32}" fill="${c.text}" font-size="20" font-weight="700">${esc(p.name)}</text><text x="${x + 18}" y="${y + 58}" fill="${c.muted}" font-size="14">${esc(p.description).slice(0, 65)}</text></a>`; }).join(""), 1280, 300);
save("Links", (t, c) => config.links.map((l, i) => `<a href="${esc(l.url)}"><rect x="${34 + i * 305}" y="85" width="270" height="68" rx="12" fill="${c.empty}" stroke="${c.border}"/><text x="${169 + i * 305}" y="126" text-anchor="middle" fill="${c.text}" font-size="18">${esc(l.label)}</text></a>`).join(""), 1280, 210);
save("Footer", (t, c) => `<text x="34" y="112" fill="${c.accent}" font-family="monospace" font-size="20">$ git push origin main</text><text x="34" y="160" fill="${c.text}" font-size="18">Everything up-to-date ✓</text>`, 1280, 210);
const names = ["header", "about", "stack", "stats", "languages", "streak", "projects", "links", "footer"];
const picture = n => `<picture><source media="(prefers-color-scheme: dark)" srcset="generated/cards/${n}-dark.svg"><img src="generated/cards/${n}-light.svg" alt="${n} card" width="100%"></picture>`;
const readme = `<!-- Generated by npm run build. Edit src/config/config.json instead. -->\n# ${config.name}\n\n${names.map(n => picture(n)).join("\n\n")}\n`;
await fs.writeFile(path.resolve(here, "../README.md"), readme);
console.log(`Rendered ${names.length} cards in light and dark themes.`);
