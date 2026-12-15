// Atualiza o bloco <!--STATS:START--> ... <!--STATS:END--> do README
// com os números reais (inclui contribuições privadas) via GitHub GraphQL.
import { readFileSync, writeFileSync } from "node:fs";

const token = process.env.GH_TOKEN;
const login = process.env.GH_LOGIN || "jonascferraz";
if (!token) {
  console.log("GH_TOKEN ausente: pulando atualização dos números.");
  process.exit(0);
}

const now = new Date();
const yearStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1)).toISOString();

const query = `
query($login: String!, $from: DateTime!) {
  user(login: $login) {
    last: contributionsCollection {
      contributionCalendar { totalContributions }
    }
    year: contributionsCollection(from: $from) {
      totalCommitContributions
      totalPullRequestContributions
      restrictedContributionsCount
    }
    repositories(ownerAffiliations: OWNER) { totalCount }
  }
}`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query, variables: { login, from: yearStart } }),
});
const json = await res.json();
if (json.errors || !json.data?.user) {
  console.error(JSON.stringify(json.errors || json, null, 2));
  process.exit(1);
}

const u = json.data.user;
const fmt = (n) => n.toLocaleString("pt-BR");
const ano = now.getUTCFullYear();
const data = now.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

const block = `<!--STATS:START-->
| 📅 Contribuições (12 meses) | 🧱 Commits em ${ano} | 🔀 Pull requests em ${ano} | 📁 Repositórios |
|:---:|:---:|:---:|:---:|
| **${fmt(u.last.contributionCalendar.totalContributions)}** | **${fmt(u.year.totalCommitContributions)}** | **${fmt(u.year.totalPullRequestContributions)}** | **${fmt(u.repositories.totalCount)}** |

<sub>Última atualização: ${data}</sub>
<!--STATS:END-->`;

const readme = readFileSync("README.md", "utf8");
const updated = readme.replace(/<!--STATS:START-->[\s\S]*?<!--STATS:END-->/, block);
writeFileSync("README.md", updated);
console.log("README atualizado.");
