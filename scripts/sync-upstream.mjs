#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix, relative, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ADAPTER = "docs/harness/antigravity.md";
const GUIDE = "docs/guide";
const UPSTREAM_REPO = "https://github.com/cursor/plugins";
const UPSTREAM_GIT = `${UPSTREAM_REPO}.git`;
const TARGET_REPO = "https://github.com/LuSlate/pstack";
const LINK = /\]\(([^)\s]+)\)/g;
const VALID_AGY_AGENT_MODELS = new Set(["inherit", "flash_lite", "flash", "pro"]);

const TERMS = [
  { key: "`Task`", re: /`Task`|\bTask (tool|subagent|call)/ },
  { key: "`AskQuestion`", re: /AskQuestion/ },
  { key: "todolist", re: /\btodo ?list\b/i },
  { key: "generalPurpose", re: /generalPurpose/ },
  { key: "poteto-agent", re: /poteto-agent/ },
  { key: "comment-sicko", re: /comment-sicko/ },
  { key: "`readonly: true`", re: /readonly: (true|false)|readonly\/Ask/ },
  { key: "`environment: \"cloud\"`", re: /environment: "(cloud|local)"/ },
  { key: "cloud_base_branch", re: /cloud_base_branch/ },
  { key: "`run_in_background: true`", re: /run_in_background/ },
  { key: "`resume`", re: /`resume`/ },
  { key: "`file_attachments`", re: /file_attachments/ },
  { key: "claude-", re: /\bclaude-[a-z]+-\d/ },
  { key: "grok-", re: /\bgrok-\d/ },
  { key: "gpt-", re: /\bgpt-\d/ },
  { key: "inherit-parent", re: /inherit-parent/ },
  { key: "pstack-models.mdc", re: /pstack-models\.mdc/ },
  { key: ".cursor/skills/", re: /\.cursor\/skills/ },
  { key: "~/.cursor/plugins/", re: /\.cursor\/plugins|\.cursor-plugin/ },
  { key: ".cursor/rules/", re: /\.cursor\/rules|always-applied rule/ },
  { key: "agent-transcripts", re: /agent-transcripts|\.cursor\/projects/ },
  { key: "Cursor-only features", re: /Bugbot|Cursor [Aa]utomation|cursor\.(sh|com)\/automations|[Cc]loud [Aa]gent|built-in PR tool/ },
];
const ROUTE_KEY = "Run another pstack skill";
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ADAPTER_LINE =
  `In Antigravity, read [the Antigravity adapter](../../${ADAPTER}) once per session before you follow this skill. ` +
  "It maps the Cursor names in pstack skills to Antigravity.";

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules" || name === ".git") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function readEntry(path) {
  return { bytes: readFileSync(path), executable: (statSync(path).mode & 0o111) !== 0 };
}

function classifySkills(baseDir) {
  const skillsDir = join(baseDir, "skills");
  const skills = readdirSync(skillsDir)
    .filter((name) => existsSync(join(skillsDir, name, "SKILL.md")))
    .sort();
  const classes = new Map();
  for (const skill of skills) {
    const dir = join(skillsDir, skill);
    const others = skills.filter((name) => name !== skill).join("|");
    const route = new RegExp(`the \\*\\*(?<bold>${others})\\*\\* skill|\`/(?<command>${others})\``, "g");
    const linksToSkill = (line, name) => line.includes(`(../${name}/`);
    const namesBareSkill = (line) =>
      [...line.matchAll(route)].some(({ groups }) => !linksToSkill(line, groups.bold ?? groups.command));
    const usesCursorNames = new Set();
    for (const path of walk(dir).filter((p) => p.endsWith(".md"))) {
      const text = readFileSync(path, "utf8");
      for (const term of TERMS) if (term.re.test(text)) usesCursorNames.add(term.key);
      if (text.split("\n").some(namesBareSkill)) usesCursorNames.add(ROUTE_KEY);
    }
    const text = readFileSync(join(dir, "SKILL.md"), "utf8");
    const wrap = usesCursorNames.size > 0 && /^# /m.test(text);
    classes.set(skill, { usesCursorNames, wrap });
  }
  return { skills, classes };
}

function validateSkillAndAdapter(baseDir, adapterText) {
  const { skills, classes } = classifySkills(baseDir);
  const problems = [];
  const users = new Map();
  for (const [skill, { usesCursorNames, wrap }] of classes) {
    if (usesCursorNames.size > 0 && !wrap) {
      problems.push(`skills/${skill}/SKILL.md uses Cursor names but has no H1`);
    }
    for (const key of usesCursorNames) users.set(key, [...(users.get(key) ?? []), skill]);
    const content = readFileSync(join(baseDir, "skills", skill, "SKILL.md"), "utf8");
    const frontmatter = content.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
    const name = frontmatter.match(/^name:(.*)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
    if (name !== skill) {
      problems.push(`skills/${skill}/SKILL.md has name ${JSON.stringify(name ?? "")}, not its folder name ${skill}`);
    }
    if (!SKILL_NAME.test(skill) || skill.length > 64) {
      problems.push(`skills/${skill} is not lowercase words joined by hyphens, at most 64 characters`);
    }
  }
  for (const [key, using] of users) {
    if (!adapterText.includes(key)) {
      problems.push(`Antigravity adapter (${ADAPTER}) has no row for ${key}, used by ${using.join(", ")}`);
    }
  }
  return { skills, classes, problems };
}

function resolveRelativeTarget(baseDir, from, href) {
  const target = href.replace(/[#?].*/, "");
  if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) return undefined;
  const normalized = posix.join(posix.dirname(from), target).replace(/\/$/, "");
  if (normalized.startsWith("..") || normalized === ".") return undefined;
  return existsSync(join(baseDir, normalized)) ? normalized : undefined;
}

function checkUnresolvedLinks(rootDir) {
  const mdFiles = walk(rootDir).filter((p) => p.endsWith(".md"));
  const dangling = [];
  for (const absPath of mdFiles) {
    const relPath = relative(rootDir, absPath).split("\\").join("/");
    const text = readFileSync(absPath, "utf8");
    for (const [, href] of text.matchAll(LINK)) {
      const target = href.replace(/[#?].*/, "");
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) continue;
      const joined = posix.join(posix.dirname(relPath), target).replace(/\/$/, "");
      if (joined.startsWith("..")) {
        dangling.push(`${relPath} links outside repo: ${href}`);
        continue;
      }
      if (!existsSync(join(rootDir, joined))) {
        dangling.push(`${relPath} links to missing target ${href} (resolved: ${joined})`);
      }
    }
  }
  return dangling;
}

function checkPotetoAgent(rootDir) {
  const problems = [];
  const agentPath = join(rootDir, "agents", "poteto-agent.md");
  if (!existsSync(agentPath)) {
    return ["Missing agents/poteto-agent.md"];
  }
  const text = readFileSync(agentPath, "utf8");
  const frontmatter = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const model = frontmatter.match(/^model:\s*(.+)$/m)?.[1]?.trim();
  if (!model || !VALID_AGY_AGENT_MODELS.has(model)) {
    problems.push(`agents/poteto-agent.md has invalid Antigravity model: ${JSON.stringify(model ?? "")}`);
  }
  if (/^is_background:/m.test(frontmatter)) {
    problems.push("agents/poteto-agent.md still contains Cursor-only is_background frontmatter");
  }
  if (text.includes("~/.cursor/plugins/") || text.includes(".cursor-plugin/plugin.json")) {
    problems.push("agents/poteto-agent.md still references Cursor plugin paths");
  }
  return problems;
}

function transformPotetoAgent(rawText) {
  const match = rawText.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    throw new Error("agents/poteto-agent.md is missing YAML frontmatter");
  }
  let [, frontmatter, body] = match;
  frontmatter = frontmatter
    .split("\n")
    .filter((line) => !/^(is_background|model|mainAgent|subagent|inheritMcp|inheritCustomizations):/.test(line))
    .join("\n");
  frontmatter +=
    "\nmodel: pro\nmainAgent: false\nsubagent: true\ninheritMcp: true\ninheritCustomizations: true";

  const cursorLookupPattern =
    /With no path, before any other work, search `~\/\.cursor\/plugins\/`[\s\S]*?If no such file exists, stop and tell your parent\./;
  const agyLookup =
    "With no path, before any other work, check `~/.gemini/config/plugins/pstack/skills/poteto-mode/SKILL.md` " +
    "(or workspace `.agents/plugins/pstack/skills/poteto-mode/SKILL.md`). " +
    "Also read [the Antigravity adapter](../docs/harness/antigravity.md) once per session to map Cursor tool, path, and model names to Antigravity. " +
    "Your skill catalog hides this skill, so a missing catalog entry does not mean pstack is absent. " +
    "If no such file exists, stop and tell your parent.";
  if (!cursorLookupPattern.test(body)) {
    throw new Error("agents/poteto-agent.md body did not match expected Cursor plugin lookup text");
  }
  body = body.replace(cursorLookupPattern, agyLookup);
  return `---\n${frontmatter}\n---\n${body}`;
}

function buildAntigravityManifest(upstreamManifest) {
  return JSON.stringify(
    {
      $schema: "https://antigravity.google/schemas/v1/plugin.json",
      name: upstreamManifest.name,
      displayName: upstreamManifest.name,
      version: upstreamManifest.version,
      description: upstreamManifest.description,
      author: upstreamManifest.author,
      homepage: upstreamManifest.homepage,
      repository: TARGET_REPO,
      license: upstreamManifest.license,
      logo: "assets/logo.png",
      keywords: upstreamManifest.keywords,
      suggestedPrompts: [
        "Run /setup-pstack to configure pstack model preferences for Antigravity",
        "Use /poteto-mode to plan and implement a change rigorously",
        "Run /interrogate to adversarially review my current branch changes",
      ],
    },
    null,
    2
  ) + "\n";
}

function buildReadme(upstreamReadme, upstreamSha) {
  const shaNote = upstreamSha ? ` (\`${upstreamSha.slice(0, 8)}\`)` : "";
  const header = `**English** | [简体中文](./README.zh-CN.md)

> **Antigravity Standalone Port of \`pstack\`**
>
> Synced from [\`cursor/plugins/pstack\`](${UPSTREAM_REPO}/tree/main/pstack)${shaNote} with Antigravity adaptations:
> - Native Antigravity manifest (\`plugin.json\`) and bundled logo (\`assets/logo.png\`)
> - Antigravity harness adapter ([docs/harness/antigravity.md](./docs/harness/antigravity.md)) wired into Cursor-referencing skills
> - Fixed \`agents/poteto-agent.md\` (\`model: pro\` and Antigravity plugin lookup path)
>
> **Install in Antigravity:**
> \`\`\`bash
> agy plugin install ${TARGET_REPO}
> \`\`\`
>
> **Sync upstream updates:**
> \`\`\`bash
> node scripts/sync-upstream.mjs
> \`\`\`

---

`;
  return header + upstreamReadme;
}

function hasPath(fileMap, target) {
  return fileMap.has(target) || [...fileMap.keys()].some((k) => k.startsWith(`${target}/`));
}

function renderFromUpstream(upstreamDir, upstreamSha) {
  const adapterAbs = join(ROOT, ADAPTER);
  if (!existsSync(adapterAbs)) {
    throw new Error(`Missing required adapter file: ${ADAPTER}`);
  }
  const adapterText = readFileSync(adapterAbs, "utf8");
  const { skills, classes, problems } = validateSkillAndAdapter(upstreamDir, adapterText);
  if (problems.length > 0) {
    for (const p of problems) console.error(`FAIL ${p}`);
    process.exit(1);
  }

  const upstreamCopies = [
    ...walk(join(upstreamDir, "skills")),
    ...walk(join(upstreamDir, "agents")),
    ...walk(join(upstreamDir, GUIDE)),
    join(upstreamDir, "assets", "logo.png"),
    join(upstreamDir, "LICENSE"),
    join(upstreamDir, ".gitignore"),
  ].filter((p) => existsSync(p));

  const files = new Map();
  for (const absPath of upstreamCopies) {
    const relPath = relative(upstreamDir, absPath).split("\\").join("/");
    files.set(relPath, readEntry(absPath));
  }
  files.set(ADAPTER, readEntry(adapterAbs));

  for (const [skill, { wrap }] of classes) {
    if (!wrap) continue;
    const relPath = `skills/${skill}/SKILL.md`;
    const text = files.get(relPath).bytes.toString("utf8");
    files.get(relPath).bytes = Buffer.from(text.replace(/^(# .*)\n+/m, `$1\n\n${ADAPTER_LINE}\n\n`));
  }

  const potetoPath = "agents/poteto-agent.md";
  files.get(potetoPath).bytes = Buffer.from(transformPotetoAgent(files.get(potetoPath).bytes.toString("utf8")));

  const upstreamManifest = JSON.parse(readFileSync(join(upstreamDir, "plugin.json"), "utf8"));
  files.set("plugin.json", { bytes: Buffer.from(buildAntigravityManifest(upstreamManifest)), executable: false });

  const upstreamReadme = readFileSync(join(upstreamDir, "README.md"), "utf8");
  files.set("README.md", { bytes: Buffer.from(buildReadme(upstreamReadme, upstreamSha)), executable: false });

  for (const [relPath, entry] of files) {
    if (!relPath.endsWith(".md") || relPath === ADAPTER) continue;
    const rewritten = entry.bytes.toString("utf8").replace(LINK, (link, href) => {
      const target = resolveRelativeTarget(upstreamDir, relPath, href);
      if (!target || hasPath(files, target)) return link;
      const kind = statSync(join(upstreamDir, target)).isDirectory() ? "tree" : "blob";
      const suffixIdx = href.search(/[#?]|$/);
      return `](${UPSTREAM_REPO}/${kind}/main/pstack/${target}${href.slice(suffixIdx)})`;
    });
    entry.bytes = Buffer.from(rewritten);
  }

  for (const managedDir of ["skills", "agents", "docs/guide", "assets"]) {
    rmSync(join(ROOT, managedDir), { recursive: true, force: true });
  }
  for (const [relPath, { bytes, executable }] of files) {
    if (relPath === ADAPTER) continue;
    const dest = join(ROOT, relPath);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, bytes);
    chmodSync(dest, executable ? 0o755 : 0o644);
  }

  const wrappedCount = [...classes.values()].filter(({ wrap }) => wrap).length;
  console.log(`Synced ${skills.length} skills (${wrappedCount} wrapped with Antigravity adapter) from upstream pstack.`);
}

function runCheck() {
  const adapterAbs = join(ROOT, ADAPTER);
  if (!existsSync(adapterAbs)) {
    console.error(`FAIL missing ${ADAPTER}`);
    process.exit(1);
  }
  const adapterText = readFileSync(adapterAbs, "utf8");
  const { skills, problems } = validateSkillAndAdapter(ROOT, adapterText);
  const agentProblems = checkPotetoAgent(ROOT);
  const dangling = checkUnresolvedLinks(ROOT);
  const allProblems = [...problems, ...agentProblems, ...dangling];
  for (const p of allProblems) console.error(`FAIL ${p}`);
  if (allProblems.length > 0) process.exit(1);
  console.log(`OK: ${skills.length} skills validated, adapter covers all Cursor terms, poteto-agent valid, 0 dangling links.`);
}

function parseArgs(argv) {
  const opts = { check: false, from: undefined, sha: undefined };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--check") opts.check = true;
    else if (arg === "--from") opts.from = argv[++i];
    else if (arg === "--sha") opts.sha = argv[++i];
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
if (opts.check) {
  runCheck();
} else if (opts.from) {
  renderFromUpstream(resolvePath(opts.from), opts.sha);
  runCheck();
} else {
  const tmp = mkdtempSync(join(tmpdir(), "pstack-sync-"));
  try {
    execFileSync("git", ["clone", "--depth=1", "--filter=blob:none", "--sparse", UPSTREAM_GIT, tmp], { stdio: "inherit" });
    execFileSync("git", ["-C", tmp, "sparse-checkout", "set", "pstack"], { stdio: "inherit" });
    const sha = execFileSync("git", ["-C", tmp, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    renderFromUpstream(join(tmp, "pstack"), sha);
    runCheck();
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
