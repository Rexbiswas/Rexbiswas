# Complete implementation guide

## Project goal

Generate a developer profile README from nine independent SVG cards: Header, About, Stack, Stats, Languages, Streak, Projects, Links and Footer. Node.js fetches data, normalizes it, renders light/dark SVG files, and writes README.md. GitHub Actions repeats the process on a schedule.

## Phase 0 — Prepare your environment

Install:
- Node.js 22 or newer
- Git
- A GitHub account
- An editor such as VS Code or Cursor

Verify:
```bash
node --version
npm --version
git --version
```

## Phase 1 — Create the profile repository

On GitHub create a **public** repository named exactly like your GitHub username. Example: username `octocat` → repository `octocat/octocat`. Back up an existing profile README before replacing it.

Clone it:
```bash
git clone https://github.com/YOUR_USERNAME/YOUR_USERNAME.git
cd YOUR_USERNAME
```
Copy the starter project files into this repository.

## Phase 2 — Configure your identity

Edit `src/config/config.json`.
- `username`: exact GitHub username.
- `name` and `shortName`: display name.
- `role`, `location`: profile headline.
- `about`: four concise timeline statements.
- `stack`: up to 16 technologies.
- `projects`: four repositories with real links and descriptions.
- `links`: social accounts and email.

Do not leave placeholder URLs in a public profile.

## Phase 3 — Install dependencies

```bash
npm install
```
The project uses Node.js ES modules, Sharp for image-processing capability, and Simple Icons as an extensible icon dependency. The starter renderer currently uses text labels for stack tiles; logo embedding can be added card-by-card.

## Phase 4 — Fetch GitHub data

The fetcher calls `https://api.github.com/graphql`.
Without a token, it writes sample data to `src/data/github.json` so the visual system can be tested offline.
With a token:
- Set `GITHUB_TOKEN` as an environment variable.
- Never paste the token into source code or configuration.
- The starter query retrieves public repository counts, stars, followers, contribution totals, and contribution calendar data.

The built-in GitHub Actions token is enough for the public profile query. Avoid creating a personal token unless you need additional access. If you do create one, grant only the minimum permissions required.

## Phase 5 — Render cards

```bash
npm run render
```
The renderer creates 18 files under `generated/cards/`: nine cards × two themes. It then creates a root `README.md` that embeds those cards with `<picture>` and `<img>` elements.

Each card is rendered independently. Change the renderer for one card without changing the others.

## Phase 6 — Understand and improve the cards

1. Header: add an optimized pixel-art avatar. The initial scaffold renders a square motif and profile text; it does not yet convert a photo into a 40×40 pixel mosaic.
2. About: timeline statements are stored in config.
3. Stack: technology names are shown in tiles. Add Simple Icons paths for logos where available.
4. Stats: uses commits, pull requests, issues, stars and public repository totals.
5. Languages: currently an approximation based on each repository's primary language. For precise percentages, fetch each repo's `languages` GraphQL connection and sum byte counts.
6. Streak: current scaffold shows annual contributions. Calculate streak lengths from `contributionCalendar.weeks[].contributionDays[]` before labeling current/longest streak.
7. Projects: four config-driven linked project cards.
8. Links: four config-driven linked cards.
9. Footer: terminal-style status message.

## Phase 7 — Test locally

```bash
npm run build
npm run validate
```
The validator checks that all 18 SVG files exist and have SVG root tags. This is a basic structural check, not a full XML or GitHub sanitizer test.

Review every SVG in a browser or editor. Check text clipping, contrast, links, image dimensions and theme variants. Then push to GitHub and inspect the actual profile. GitHub's SVG sanitization may differ from local browser rendering.

## Phase 8 — Publish

```bash
git add .
git commit -m "Build animated GitHub profile"
git push origin main
```
The profile README appears when the repository name matches your username.

## Phase 9 — Enable automation

The workflow `.github/workflows/profile-cards.yml`:
- Runs daily at 00:17 UTC.
- Supports manual `workflow_dispatch`.
- Runs when config/source files change.
- Installs locked dependencies.
- Fetches data, renders cards, and commits only generated changes.

On GitHub, open repository Settings → Actions → General → Workflow permissions and allow read/write access. The workflow explicitly requests `contents: write`. Inspect the Actions run log after the first push.

## Phase 10 — Maintain it

Before editing locally:
```bash
git pull origin main
```
Update only `src/config/config.json` for profile details. Run `npm run build`, inspect the result, and push. Scheduled runs may commit generated files, so pull before starting new local work.

## Troubleshooting

**API returns 401/Bad credentials:** check the secret/environment variable name and token validity. Use `GITHUB_TOKEN` consistently.

**GraphQL says resource not accessible:** check token permissions and whether the requested data is public.

**Workflow cannot push:** verify Settings → Actions → General → Workflow permissions and `permissions: contents: write`.

**Old cards remain visible:** check that generated files were committed, then refresh after a short delay. GitHub/CDN caching can delay updates.

**README images are broken:** confirm the SVGs are committed at `generated/cards/` and paths in README are relative to the repository root.

**Local rendering differs from GitHub:** simplify SVG features and inspect the actual GitHub page. Avoid external SVG resources and unsupported embedded content.

## Production hardening checklist

- Pin GitHub Actions to reviewed full commit SHAs.
- Add pagination for repository/language queries.
- Use byte-based language statistics rather than primary-language counts.
- Calculate current and longest contribution streak accurately.
- Add robust API retry/backoff and GraphQL error handling.
- Add XML parsing validation and SVG size limits.
- Add workflow concurrency and avoid recursive update triggers.
- Respect reduced-motion preferences and verify GitHub support.
- Optimize avatar assets and avoid duplicating large base64 images.
- Never expose tokens in logs, generated assets, or commits.
