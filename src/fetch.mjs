import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const username = process.env.GITHUB_USERNAME || JSON.parse(
  await fs.readFile(new URL("./config/config.json", import.meta.url), "utf8")
).username;
const token = process.env.GITHUB_TOKEN;
const out = fileURLToPath(new URL("./data/github.json", import.meta.url));

if (!token) {
  console.log("GITHUB_TOKEN is not set. Writing sample data for local preview.");
  await fs.mkdir(path.dirname(out), { recursive: true });
  await fs.writeFile(out, JSON.stringify(sampleData(username), null, 2));
  process.exit(0);
}
if (!username || username === "YOUR_GITHUB_USERNAME") {
  throw new Error("Set username in src/config/config.json before fetching.");
}

const query = `query($login:String!) {
  user(login:$login) {
    name login url followers { totalCount }
    repositories(first:100, ownerAffiliations:OWNER, privacy:PUBLIC, orderBy:{field:UPDATED_AT,direction:DESC}) {
      totalCount nodes { name url description stargazerCount forkCount primaryLanguage { name color } }
    }
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;
const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query, variables: { login: username } })
});
if (!response.ok) throw new Error(`GitHub API HTTP ${response.status}: ${await response.text()}`);
const payload = await response.json();
if (payload.errors?.length) throw new Error(payload.errors.map(e => e.message).join("; "));
const u = payload.data.user;
if (!u) throw new Error(`GitHub user "${username}" was not found.`);
const repos = u.repositories.nodes;
const stars = repos.reduce((sum, repo) => sum + repo.stargazerCount, 0);
const languageBytes = {};
for (const repo of repos) {
  if (repo.primaryLanguage?.name) languageBytes[repo.primaryLanguage.name] =
    (languageBytes[repo.primaryLanguage.name] || 0) + 1;
}
const totalLang = Object.values(languageBytes).reduce((a,b)=>a+b,0) || 1;
const languages = Object.entries(languageBytes).map(([name,count])=>({
  name, percent: Math.round(count / totalLang * 100)
})).sort((a,b)=>b.percent-a.percent);
const data = {
  fetchedAt: new Date().toISOString(),
  username: u.login,
  profileUrl: u.url,
  followers: u.followers.totalCount,
  publicRepos: u.repositories.totalCount,
  stars,
  commits: u.contributionsCollection.totalCommitContributions,
  pullRequests: u.contributionsCollection.totalPullRequestContributions,
  issues: u.contributionsCollection.totalIssueContributions,
  totalContributions: u.contributionsCollection.contributionCalendar.totalContributions,
  weeks: u.contributionsCollection.contributionCalendar.weeks,
  languages,
  repositories: repos
};
await fs.mkdir(path.dirname(out), { recursive: true });
await fs.writeFile(out, JSON.stringify(data, null, 2));
console.log(`Fetched GitHub data for ${u.login}.`);
function sampleData(login) {
  const weeks = Array.from({ length: 53 }, (_, w) => ({
    contributionDays: Array.from({ length: 7 }, (__, d) => {
      const date = new Date(Date.now() - ((52 - w) * 7 + (6 - d)) * 86400000).toISOString().slice(0, 10);
      const v = (w * 7 + d * 3) % 11;
      const contributionCount = v < 4 ? 0 : v < 7 ? 2 : v < 9 ? 5 : v === 9 ? 9 : 14;
      return { date, contributionCount };
    })
  }));
  const totalContributions = weeks.flatMap(w => w.contributionDays).reduce((s, d) => s + d.contributionCount, 0);
  return {sample:true, fetchedAt:new Date().toISOString(), username:login, profileUrl:`https://github.com/${login}`,
    followers:12, publicRepos:18, stars:34, commits:120, pullRequests:14, issues:8,
    totalContributions, weeks, languages:[{name:"JavaScript",percent:45},{name:"TypeScript",percent:30},{name:"Python",percent:15},{name:"CSS",percent:10}],
    repositories:[]};
}
