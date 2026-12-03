#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { classifyCommand, classifyMcp, classifyPath } from "./guard.mjs";
import * as learn from "./learn.mjs";

const TAIL_LINES = 20;
const TAIL_CHARS = 2000;
const PENDING = "@pending";
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?|_test\.(go|py|rb|rs|ts|js)|^test_.*\.py|Test\.(php|java|kt|cs))$/;
const TEST_DIRS = new Set(["__tests__", "tests", "test", "spec", "specs"]);
const TRIVIAL = /^\s*(true|:|exit\s+0|echo\b[^|;&]*)\s*$|(\|\||;)\s*(true|:|exit\s+0)\s*$/;
const LANES = {
  quick: { rank: 0, min: 1, max: 3, files: 3, lines: 60 },
  standard: { rank: 1, min: 3, max: 8, files: 15 },
  deep: { rank: 2, min: 5, max: 12 },
  goal: { rank: 3, min: 1, max: 20 },
};
const DELIVERIES = ["commit", "pr", "stack"];
const GRANTS = ["git", "data", "outbound", "secrets"];
const DAY = 86400000;
const KEEP_DAYS = 30;
const RULE_TTL_DAYS = 90;
const FACTS_CAP = 30;
const BENIGN = ["ls", "git status", "git diff", "npm test", "cat README.md"];
const REVIEW_ITEM ={ id: "review", what: "A review of the final diff reports no gaps", check: "manual", expect: "green" };

class LedgerError extends Error {}

function writeAtomic(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, path);
}

function git(root, ...args) {
  return execFileSync("git", ["-c", "core.quotePath=false", ...args], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

function tryGit(root, ...args) {
  try {
    return git(root, ...args);
  } catch {
    return null;
  }
}

function gitOk(root, ...args) {
  return spawnSync("git", args, { cwd: root, stdio: "ignore" }).status === 0;
}

function real(p) {
  try {
    return realpathSync(p);
  } catch {
    return join(real(dirname(p)), basename(p));
  }
}

const repos = new Map();

function repoInfo(dir) {
  if (repos.has(dir)) return repos.get(dir);
  const out = tryGit(dir, "rev-parse", "--path-format=absolute", "--show-toplevel", "--git-common-dir");
  const [top, common] = out ? out.split("\n") : [];
  const info = top && common ? { top: real(top), common: real(common) } : null;
  repos.set(dir, info);
  if (info) repos.set(info.top, info);
  return info;
}

function findRoot(cwd) {
  return repoInfo(cwd)?.top ?? real(cwd);
}

function currentBranch(root) {
  return tryGit(root, "rev-parse", "--abbrev-ref", "HEAD");
}

const trunks = new Map();

function trunk(root) {
  if (trunks.has(root)) return trunks.get(root);
  const head = tryGit(root, "symbolic-ref", "--short", "refs/remotes/origin/HEAD");
  const name = head ? head.replace(/^origin\//, "") : gitOk(root, "rev-parse", "--verify", "-q", "master") && !gitOk(root, "rev-parse", "--verify", "-q", "main") ? "master" : "main";
  trunks.set(root, name);
  return name;
}

function stateDir(root) {
  const info = repoInfo(root);
  return info ? join(info.common, "morpheus") : join(root, ".morpheus", "state");
}

function repoKey(root) {
  return createHash("sha256").update(stateDir(root)).digest("hex").slice(0, 12);
}

function dataDir(root) {
  if (process.env.CLAUDE_PLUGIN_DATA) return process.env.CLAUDE_PLUGIN_DATA;
  const pointer = join(stateDir(root), "data-dir");
  return existsSync(pointer) ? readFileSync(pointer, "utf8").trim() : join(homedir(), ".claude", "plugins", "data", "morpheus");
}

function rememberDataDir(root) {
  if (!process.env.CLAUDE_PLUGIN_DATA) return;
  const pointer = join(stateDir(root), "data-dir");
  if (existsSync(pointer) && readFileSync(pointer, "utf8").trim() === process.env.CLAUDE_PLUGIN_DATA) return;
  mkdirSync(stateDir(root), { recursive: true });
  writeFileSync(pointer, process.env.CLAUDE_PLUGIN_DATA);
}

function configOf(root) {
  const p = join(root, ".morpheus", "config.json");
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : {};
}

function now() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

function slug(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "task";
}

function tail(text) {
  return text.trimEnd().split("\n").slice(-TAIL_LINES).join("\n").slice(-TAIL_CHARS);
}

function list(value) {
  return [].concat(value ?? []);
}

function trimSlash(p) {
  return p.replace(/\/+$/, "");
}

function hashSpec(spec) {
  return createHash("sha256").update(JSON.stringify(spec)).digest("hex");
}

function taskPath(root, id) {
  return join(stateDir(root), "tasks", `${id}.json`);
}

function lockPath(root, id) {
  return join(dataDir(root), "locks", repoKey(root), `${id}.json`);
}

function loadTask(root, id) {
  const p = taskPath(root, id);
  if (!existsSync(p)) throw new LedgerError(`no task ${id}`);
  return JSON.parse(readFileSync(p, "utf8"));
}

function saveTask(root, task) {
  task.updated = now();
  writeAtomic(taskPath(root, task.id), JSON.stringify(task, null, 2) + "\n");
  writeBoard(root, task.goal ?? task.id);
}

function boardPath(root, goalId) {
  return join(root, ".morpheus", "goals", `${goalId}.md`);
}

function writeBoard(root, goalId) {
  try {
    const goal = loadTask(root, goalId);
    if (goal.status === "proposed") return;
    const spec = specOf(root, goal);
    if (spec.lane !== "goal") return;
    const parts = partsOf(root, goalId).sort((a, b) => a.created.localeCompare(b.created));
    const partLine = (p) => {
      const s = tryLock(root, p)?.spec;
      const proven = s ? `, ${s.items.length - unproven(p, s).length}/${s.items.length} proven` : "";
      const mark = p.status === "done" ? "x" : p.status === "blocked" ? "!" : " ";
      return `- [${mark}] ${p.title} (${p.status}${p.blocked ? `: ${p.blocked}` : ""}${proven}) \`${p.id}\``;
    };
    const notes = [goal, ...parts].flatMap((t) => t.log.map((l) => ({ ...l, id: t.id }))).sort((a, b) => a.ts.localeCompare(b.ts));
    const text = [
      `# Goal: ${goal.title}`,
      "",
      `Status: ${goal.status}${goal.blocked ? ` (${goal.blocked})` : ""}. Delivery: ${spec.grants.delivery}. Branch: ${goal.branch ?? "-"}.`,
      `Pick it up in a new session by typing \`attach ${goal.id}\`. This file is written by the ledger; edits to it are overwritten.`,
      "",
      "## Acceptance criteria",
      "",
      ...spec.items.map((i) => `- [${passes(goal, i) ? "x" : " "}] ${i.what} (${i.check === "manual" ? "manual proof" : `\`${i.check}\``})`),
      "",
      "## Parts",
      "",
      ...(parts.length ? parts.map(partLine) : ["None yet."]),
      "",
      "## Boundary",
      "",
      `- May change: ${spec.scope.in.join(", ") || "anywhere"}`,
      `- Must not touch: ${spec.scope.out.join(", ") || "-"}`,
      `- Existing tests it may edit: ${spec.tests_allowed.join(", ") || "none"}`,
      `- Grants: ${spec.grants.allow.join(", ") || "none"}${spec.grants.merge ? ", merge" : ""}`,
      ...(notes.length ? ["", "## Log", "", ...notes.map((l) => `- ${l.ts} \`${l.id}\`: ${l.note}`)] : []),
      "",
    ].join("\n");
    const path = boardPath(root, goalId);
    if (!existsSync(path) || readFileSync(path, "utf8") !== text) writeAtomic(path, text);
  } catch {
    return;
  }
}

function listTasks(root) {
  const dir = join(stateDir(root), "tasks");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => {
      try {
        return [JSON.parse(readFileSync(join(dir, f), "utf8"))];
      } catch {
        process.stderr.write(`ledger: unreadable task file ${f}\n`);
        return [];
      }
    });
}

function lockOf(root, task) {
  const p = lockPath(root, task.id);
  if (!existsSync(p)) throw new LedgerError(`${task.id} has no lock. The owner approves a contract by typing \`approve ${task.code}\`.`);
  const lock = JSON.parse(readFileSync(p, "utf8"));
  if (lock.hash !== hashSpec(lock.spec)) throw new LedgerError(`${task.id}: lock does not match its hash`);
  return lock;
}

function tryLock(root, task) {
  try {
    return lockOf(root, task);
  } catch {
    return null;
  }
}

function specOf(root, task) {
  return task.status === "proposed" ? task.spec : lockOf(root, task).spec;
}

function writeLock(root, task, spec, approved) {
  writeAtomic(lockPath(root, task.id), JSON.stringify({ id: task.id, spec, hash: hashSpec(spec), approved }, null, 2) + "\n");
}

function sessionPath(root, sessionId) {
  return join(stateDir(root), "sessions", String(sessionId).replace(/[^\w-]/g, "_"));
}

function sessionRootPath(root, sessionId) {
  return join(dataDir(root), "sessions", String(sessionId).replace(/[^\w-]/g, "_"));
}

function bind(root, sessionId, value) {
  if (!sessionId) return;
  writeAtomic(sessionPath(root, sessionId), value);
  writeAtomic(sessionRootPath(root, sessionId), root);
}

function unbind(root, sessionId) {
  if (!sessionId) return;
  rmSync(sessionPath(root, sessionId), { force: true });
  rmSync(sessionRootPath(root, sessionId), { force: true });
}

function sessionRoot(cwdRoot, sessionId) {
  const pointer = sessionId && sessionRootPath(cwdRoot, sessionId);
  if (!pointer || !existsSync(pointer)) return cwdRoot;
  const boundRoot = readFileSync(pointer, "utf8").trim();
  return stateDir(boundRoot) === stateDir(cwdRoot) ? cwdRoot : boundRoot;
}

function outside(rel) {
  return rel === ".." || rel.startsWith("../") || isAbsolute(rel);
}

function boundTask(root, sessionId) {
  const p = sessionId && sessionPath(root, sessionId);
  if (!p || !existsSync(p)) return {};
  const value = readFileSync(p, "utf8").trim();
  if (value === PENDING) return { pending: true };
  try {
    const task = loadTask(root, value);
    return { task, spec: specOf(root, task) };
  } catch (e) {
    return { broken: `Morpheus cannot read the contract bound to this session (${e.message}). Stop and tell the owner; they can type \`release\` to unbind.` };
  }
}

function fingerprint(root) {
  const index = tryGit(root, "rev-parse", "--path-format=absolute", "--git-path", "index");
  if (!index) return null;
  const tmp = join(tmpdir(), `morpheus-index-${process.pid}-${Date.now()}`);
  const opts = { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, GIT_INDEX_FILE: tmp } };
  try {
    if (existsSync(index)) copyFileSync(index, tmp);
    execFileSync("git", ["add", "-A", "--", ".", ":(exclude).morpheus"], opts);
    return execFileSync("git", ["write-tree"], opts).trim();
  } catch {
    return null;
  } finally {
    rmSync(tmp, { force: true });
  }
}

function fileSha(root, rel) {
  const p = join(root, rel);
  return existsSync(p) && statSync(p).isFile() ? createHash("sha256").update(readFileSync(p)).digest("hex") : "absent";
}

function dirtyFiles(root) {
  const tracked = tryGit(root, "diff", "--name-only", "HEAD") ?? "";
  const untracked = tryGit(root, "ls-files", "--others", "--exclude-standard") ?? "";
  const paths = `${tracked}\n${untracked}`.split("\n").filter((p) => p && !p.startsWith(".morpheus/"));
  return Object.fromEntries(paths.map((p) => [p, fileSha(root, p)]));
}

function untouchedDirty(root, spec) {
  return new Set(Object.entries(spec.dirty ?? {}).filter(([path, sha]) => fileSha(root, path) === sha).map(([path]) => path));
}

function auditBase(root, spec) {
  const main = trunk(root);
  if (currentBranch(root) === main) return spec.base;
  const fork = tryGit(root, "merge-base", "HEAD", `refs/remotes/origin/${main}`);
  return fork && fork !== spec.base && gitOk(root, "merge-base", "--is-ancestor", spec.base, fork) ? fork : spec.base;
}

function changedFiles(root, spec) {
  const base = auditBase(root, spec);
  const out = [];
  for (const line of (tryGit(root, "diff", "--name-status", "-M", base) ?? "").split("\n").filter(Boolean)) {
    const [status, from, to] = line.split("\t");
    if (status.startsWith("R")) out.push({ path: from, existing: true }, { path: to, existing: false });
    else out.push({ path: from, existing: status !== "A" });
  }
  for (const path of (tryGit(root, "ls-files", "--others", "--exclude-standard") ?? "").split("\n").filter(Boolean)) out.push({ path, existing: false });
  const skip = untouchedDirty(root, spec);
  return out.filter((f) => !f.path.startsWith(".morpheus/") && !skip.has(f.path));
}

function changedLines(root, spec) {
  const skip = untouchedDirty(root, spec);
  return (tryGit(root, "diff", "--numstat", auditBase(root, spec)) ?? "")
    .split("\n")
    .filter(Boolean)
    .reduce((sum, line) => {
      const [added, removed, path] = line.split("\t");
      return skip.has(path) ? sum : sum + (Number(added) || 0) + (Number(removed) || 0);
    }, 0);
}

function isTestPath(rel) {
  if (TEST_FILE.test(basename(rel))) return true;
  return rel.split("/").slice(0, -1).some((seg) => TEST_DIRS.has(seg));
}

function under(rel, prefix) {
  return rel === prefix || rel.startsWith(`${prefix}/`);
}

function pathViolation(rel, spec, existing) {
  const out = spec.scope.out.find((o) => under(rel, o) || rel.split("/").includes(o));
  if (out) return `${rel} is in scope.out (${out})`;
  if (isTestPath(rel)) return existing && !spec.tests_allowed.includes(rel) ? `${rel} is an existing test not in tests_allowed` : null;
  if (spec.scope.in.length && !spec.scope.in.some((p) => under(rel, p))) return `${rel} is outside scope.in`;
  return null;
}

function audit(root, spec) {
  const files = changedFiles(root, spec);
  const violations = files.map((f) => pathViolation(f.path, spec, f.existing)).filter(Boolean);
  const lane = LANES[spec.lane];
  if (lane.files && files.length > lane.files) violations.push(`${files.length} files changed, the ${spec.lane} lane allows ${lane.files}`);
  if (lane.lines && changedLines(root, spec) > lane.lines) violations.push(`more than ${lane.lines} lines changed in the ${spec.lane} lane`);
  return violations;
}

function passes(task, item) {
  const ev = task.evidence[item.id];
  return Boolean(ev && (ev.artifact ? true : ev.exit === 0));
}

function unproven(task, spec) {
  return spec.items.filter((i) => !passes(task, i));
}

function parseFlags(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) {
      positional.push(a);
      continue;
    }
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      flags[key] = true;
    } else {
      flags[key] = flags[key] === undefined ? next : [].concat(flags[key], next);
      i++;
    }
  }
  return { flags, positional };
}

function parseItem(spec) {
  const eq = spec.indexOf("=");
  const sep = spec.indexOf("::", eq);
  const id = spec.slice(0, eq);
  if (eq < 1 || sep < 0 || !/^[a-z0-9-]+$/i.test(id)) throw new LedgerError(`bad --item ${spec}, expected id="what"::check`);
  const check = spec.slice(sep + 2).trim();
  if (!check) throw new LedgerError(`item ${id} has no check`);
  if (check !== "manual" && TRIVIAL.test(check)) throw new LedgerError(`item ${id}: \`${check}\` proves nothing. Name a command that fails when the behavior is missing.`);
  return { id, what: spec.slice(eq + 1, sep).replace(/^"|"$/g, ""), check, expect: "green" };
}

function validateSpec(spec) {
  const lane = LANES[spec.lane];
  if (!lane) throw new LedgerError(`--lane must be one of ${Object.keys(LANES).join(", ")}`);
  if (!DELIVERIES.includes(spec.grants.delivery)) throw new LedgerError(`--delivery must be one of ${DELIVERIES.join(", ")}. Ask the owner which.`);
  const bad = spec.grants.allow.find((g) => !GRANTS.includes(g));
  if (bad) throw new LedgerError(`unknown --grant ${bad}, expected ${GRANTS.join(", ")}`);
  const own = spec.items.filter((i) => i.id !== REVIEW_ITEM.id);
  if (own.length < lane.min || own.length > lane.max) throw new LedgerError(`the ${spec.lane} lane takes ${lane.min} to ${lane.max} items, got ${own.length}`);
  if (!own.some((i) => i.check !== "manual")) throw new LedgerError("a contract needs at least one command check");
  if (new Set(spec.items.map((i) => i.id)).size !== spec.items.length) throw new LedgerError("item ids must be unique");
  if (lane.rank > 0 && !spec.no_red && !spec.items.some((i) => i.expect === "red")) throw new LedgerError(`a ${spec.lane} contract needs one check that fails today: mark it with --red <id>. For work with no such check, such as a pure refactor, pass --no-red "<reason>" and the owner sees it.`);
  if (lane.rank > 0 && spec.lane !== "goal" && !spec.items.some((i) => i.id === REVIEW_ITEM.id)) spec.items.push({ ...REVIEW_ITEM });
  return spec;
}

function goalOf(root, id) {
  const task = loadTask(root, id);
  const lock = lockOf(root, task);
  if (lock.spec.lane !== "goal") throw new LedgerError(`${id} is not a goal`);
  if (task.status !== "running") throw new LedgerError(`goal ${id} is ${task.status}`);
  return { task, lock, spec: lock.spec };
}

function tryGoal(root, id) {
  try {
    return goalOf(root, id);
  } catch {
    return null;
  }
}

function partsOf(root, goalId) {
  return listTasks(root).filter((t) => t.goal === goalId);
}

function outsideGoal(root, spec, goal) {
  if (spec.lane === "goal") return "a part cannot be a goal";
  if (spec.grants.delivery !== goal.grants.delivery) return `delivery ${spec.grants.delivery}, the goal says ${goal.grants.delivery}`;
  const grant = spec.grants.allow.find((g) => !goal.grants.allow.includes(g));
  if (grant) return `the "${grant}" grant is not in the goal`;
  if (spec.grants.merge && !goal.grants.merge) return "the goal does not grant merging";
  if (goal.scope.in.length) {
    if (!spec.scope.in.length) return `scope.in is empty, the goal limits it to ${goal.scope.in.join(", ")}`;
    const wide = spec.scope.in.find((p) => !goal.scope.in.some((g) => under(p, g)));
    if (wide) return `${wide} is outside the goal's scope.in`;
  }
  const missing = goal.scope.out.find((o) => !spec.scope.out.includes(o));
  if (missing) return `scope.out must keep ${missing}`;
  const test = spec.tests_allowed.find((t) => !goal.tests_allowed.includes(t) && gitOk(root, "cat-file", "-e", `${goal.base}:${t}`));
  if (test) return `${test} is a test that existed before the goal and the goal does not allow editing it`;
  return null;
}

function rebindFamily(root, goalId, to) {
  const dir = join(stateDir(root), "sessions");
  if (!existsSync(dir)) return;
  const family = new Set([goalId, ...partsOf(root, goalId).map((t) => t.id)]);
  for (const name of readdirSync(dir)) {
    if (name.endsWith(".tmp")) continue;
    const p = join(dir, name);
    if (family.has(readFileSync(p, "utf8").trim())) writeAtomic(p, to);
  }
}

function runCheck(root, task, item, tree) {
  const r = spawnSync("sh", ["-c", item.check], { cwd: root, encoding: "utf8", timeout: 600000, maxBuffer: 64 * 1024 * 1024 });
  const code = r.status ?? 124;
  task.evidence[item.id] = { cmd: item.check, exit: code, tail: tail(`${r.stdout ?? ""}${r.stderr ?? ""}`), tree, ts: now() };
  return code;
}

function renderSpec(spec) {
  const g = spec.grants;
  return [
    `${spec.title}  [${spec.lane} lane, delivery ${g.delivery}]`,
    ...spec.items.map((i) => `  ${i.id}: ${i.what}\n      ${i.check === "manual" ? "manual, proven with an artifact" : i.check}${i.expect === "red" ? "  (fails today)" : ""}`),
    `  scope in: ${spec.scope.in.join(", ") || "anywhere"}   out: ${spec.scope.out.join(", ") || "-"}`,
    `  existing tests it may edit: ${spec.tests_allowed.join(", ") || "none"}`,
    ...(spec.no_red ? [`  no failing-first check, because: ${spec.no_red}`] : []),
    ...(Object.keys(spec.dirty ?? {}).length ? [`  already modified before this contract, audited only if changed again: ${Object.keys(spec.dirty).join(", ")}`] : []),
    `  grants: autonomy ${g.autonomy}, merge ${g.merge ? "yes" : "no"}, hard blocks lifted: ${g.allow.join(", ") || "none"}`,
  ].join("\n");
}

function formatTask(root, task) {
  let spec;
  try {
    spec = specOf(root, task);
  } catch (e) {
    return `${task.id}  ${task.status}  ${e.message}`;
  }
  const head = `${task.id}  ${task.status}  ${spec.items.length - unproven(task, spec).length}/${spec.items.length}  ${spec.lane}  ${task.branch ?? "-"}`;
  const pending = task.pending ? [`  amendment ${task.pending.code} awaits the owner: ${task.pending.reason}`] : [];
  const blocked = task.status === "blocked" && task.blocked ? [`  blocked: ${task.blocked}. Tell the owner. It runs again when they type: resume ${task.id}`] : [];
  return [head, ...spec.items.map((i) => `  ${passes(task, i) ? "PASS" : "----"} ${i.id}  ${i.what}`), ...pending, ...blocked].join("\n");
}

function receipt(root, task) {
  const lock = lockOf(root, task);
  const lines = lock.spec.items.map((i) => {
    const ev = task.evidence[i.id];
    const proof = ev?.artifact ? `manual: ${ev.note}` : `\`${i.check}\` exit ${ev?.exit ?? "-"}`;
    return `- [${passes(task, i) ? "x" : " "}] ${i.id}: ${i.what} (${proof})`;
  });
  const amended = task.amendments ?? 0;
  return [`Morpheus-Contract: ${task.id} (${lock.spec.lane}, ${lock.spec.grants.delivery})`, ...lines, `Approved ${lock.approved.ts} in session ${String(lock.approved.session).slice(0, 8)}, ${amended} amendment${amended === 1 ? "" : "s"}.`].join("\n");
}

function cmdInit(root, { flags }) {
  const cfg = { ...configOf(root), ...(flags.receipt ? { receipt: flags.receipt } : {}) };
  mkdirSync(join(root, ".morpheus"), { recursive: true });
  writeFileSync(join(root, ".morpheus", "config.json"), JSON.stringify(cfg, null, 2) + "\n");
  return `.morpheus/config.json: ${JSON.stringify(cfg)}`;
}

function cmdPropose(root, { flags, positional }) {
  const title = positional[0];
  if (!title) throw new LedgerError('usage: propose "<title>" --lane quick|standard|deep --delivery commit|pr|stack --item id="what"::check ... [--red id | --no-red "<reason>"] [--scope-in p] [--scope-out p] [--test path] [--grant class] [--merge]');
  const base = tryGit(root, "rev-parse", "HEAD");
  if (!base) throw new LedgerError("a contract is audited against a commit, and this repository has none. Make an initial commit first.");
  const goal = typeof flags.goal === "string" ? goalOf(root, flags.goal) : null;
  const red = list(flags.red);
  const items = list(flags.item).map(parseItem);
  for (const id of red) {
    const item = items.find((i) => i.id === id && i.check !== "manual");
    if (!item) throw new LedgerError(`--red ${id} names no command item`);
    item.expect = "red";
  }
  const spec = validateSpec({
    title,
    lane: flags.lane ?? "standard",
    items,
    scope: { in: list(flags["scope-in"]).map(trimSlash), out: [...new Set([...list(flags["scope-out"]).map(trimSlash), ...(goal?.spec.scope.out ?? [])])] },
    tests_allowed: list(flags.test),
    grants: { autonomy: goal ? "away" : "ask", delivery: flags.delivery ?? goal?.spec.grants.delivery, merge: Boolean(flags.merge), allow: list(flags.grant) },
    ...(typeof flags["no-red"] === "string" ? { no_red: flags["no-red"] } : {}),
    base,
    dirty: dirtyFiles(root),
  });
  const beyond = goal && outsideGoal(root, spec, goal.spec);
  if (beyond) throw new LedgerError(`this part is outside goal ${goal.task.id}: ${beyond}. Narrow it. If the goal itself is too tight, amend the goal and the owner decides.`);
  const stem = `${now().slice(0, 10)}-${slug(title)}`;
  let id = stem;
  for (let n = 2; existsSync(taskPath(root, id)) && loadTask(root, id).status !== "proposed"; n++) id = `${stem}-${n}`;
  const task = { id, title, status: "proposed", created: now(), updated: now(), branch: currentBranch(root), amendments: 0, spec, code: hashSpec(spec).slice(0, 4), pending: null, evidence: {}, log: [], gate: { blocks: 0, sig: "", stalled: false } };
  for (const item of spec.items.filter((i) => i.expect === "red")) {
    if (runCheck(root, task, item, null) === 0) throw new LedgerError(`item ${item.id} is marked red but already passes. It would not fail if the change were reverted.`);
  }
  task.evidence = {};
  if (goal) {
    task.goal = goal.task.id;
    task.status = "running";
    writeLock(root, task, spec, { ts: now(), session: goal.lock.approved.session, goal: goal.task.id });
    saveTask(root, task);
    rebindFamily(root, goal.task.id, id);
    return `${id}\n${renderSpec(spec)}\n\nLocked as a part of goal ${goal.task.id}, which the owner approved. This session is bound to it. Build it, prove it, and finish with \`morpheus-ledger done ${id}\`.`;
  }
  saveTask(root, task);
  if (spec.lane === "goal") return `${id}\n${renderSpec(spec)}\n\nShow the owner this goal in full: every criterion, the scope, the delivery, and the grants. It locks when they type: approve ${task.code}\nAfter that each part you propose with \`--goal ${id}\` locks without them, and you build until every criterion passes. Do not edit code before that.\nEnd the reply with a Next block that gives that line for the owner to type, and \`release\` to drop it.`;
  return `${id}\n${renderSpec(spec)}\n\nShow the owner this contract in full. It locks when they type: approve ${task.code}\n(or \`approve ${task.code} away\` to grant autonomy). Do not edit code before that.\nEnd the reply with a Next block that gives those lines for the owner to type, and \`release\` to drop it.`;
}

function isStrengthening(flags) {
  return !flags.drop && !flags.lane && !flags["scope-in"] && !flags.test && !flags.grant && !flags.merge && !flags.delivery && !flags["no-red"];
}

function cmdAmend(root, { flags, positional }) {
  const task = loadTask(root, positional[0]);
  if (typeof flags.reason !== "string") throw new LedgerError('usage: amend <task> --reason "<why>" [--item id="what"::check] [--drop id] [--lane l] [--scope-in p] [--scope-out p] [--test path] [--grant class] [--merge] [--delivery d] [--no-red "<why>"]');
  const lock = lockOf(root, task);
  const old = lock.spec;
  const drop = list(flags.drop);
  if (flags.lane && (!LANES[flags.lane] || (flags.lane === "goal") !== (old.lane === "goal"))) throw new LedgerError(`unknown lane ${flags.lane}`);
  const spec = validateSpec({
    ...old,
    lane: flags.lane ?? old.lane,
    items: [...old.items.filter((i) => !drop.includes(i.id)), ...list(flags.item).map(parseItem)],
    scope: { in: [...old.scope.in, ...list(flags["scope-in"]).map(trimSlash)], out: [...old.scope.out, ...list(flags["scope-out"]).map(trimSlash)] },
    tests_allowed: [...old.tests_allowed, ...list(flags.test)],
    ...(typeof flags["no-red"] === "string" ? { no_red: flags["no-red"] } : {}),
    grants: { ...old.grants, delivery: flags.delivery ?? old.grants.delivery, merge: old.grants.merge || Boolean(flags.merge), allow: [...new Set([...old.grants.allow, ...list(flags.grant)])] },
  });
  if (isStrengthening(flags)) {
    writeLock(root, task, spec, lock.approved);
    task.amendments = (task.amendments ?? 0) + 1;
    task.log.push({ ts: now(), note: `amended (strengthening): ${flags.reason}` });
    saveTask(root, task);
    return `${task.id}: amended and locked\n${renderSpec(spec)}`;
  }
  const goal = task.goal ? tryGoal(root, task.goal) : null;
  if (goal && !outsideGoal(root, spec, goal.spec)) {
    writeLock(root, task, spec, lock.approved);
    task.amendments = (task.amendments ?? 0) + 1;
    task.log.push({ ts: now(), note: `amended (inside goal ${task.goal}): ${flags.reason}` });
    saveTask(root, task);
    return `${task.id}: amended and locked. It stays inside goal ${task.goal}, so it did not need the owner. Report it at the end.\n${renderSpec(spec)}`;
  }
  task.pending = { spec, code: hashSpec(spec).slice(0, 4), reason: flags.reason };
  if (old.grants.autonomy === "away") task.status = "blocked";
  task.log.push({ ts: now(), note: `amendment proposed: ${flags.reason}` });
  saveTask(root, task);
  return `${task.id}: this amendment loosens the contract, so it needs the owner.\n${renderSpec(spec)}\n\nReason: ${flags.reason}\nIt applies when they type: approve ${task.pending.code}`;
}

function cmdRun(root, { positional }) {
  const [id, itemId] = positional;
  const task = loadTask(root, id);
  const spec = lockOf(root, task).spec;
  const targets = spec.items.filter((i) => i.check !== "manual" && (!itemId || i.id === itemId));
  if (!targets.length) throw new LedgerError(itemId ? `no command item ${itemId}` : "no command items");
  const tree = fingerprint(root);
  const lines = [];
  for (const item of targets) {
    const code = runCheck(root, task, item, tree);
    lines.push(`${code === 0 ? "PASS" : "FAIL"} ${item.id} (exit ${code})`);
    if (code !== 0) lines.push(task.evidence[item.id].tail);
  }
  saveTask(root, task);
  return { text: lines.join("\n"), code: targets.some((i) => !passes(task, i)) ? 1 : 0 };
}

function cmdPass(root, { positional, flags }) {
  const [id, itemId] = positional;
  const task = loadTask(root, id);
  const lock = lockOf(root, task);
  const item = lock.spec.items.find((i) => i.id === itemId);
  if (!item) throw new LedgerError(`no item ${itemId}`);
  if (item.check !== "manual") throw new LedgerError(`${itemId} is a command item, use run`);
  if (typeof flags.artifact !== "string" || typeof flags.note !== "string") throw new LedgerError("manual pass needs --artifact <path> --note <line>");
  const artifact = isAbsolute(flags.artifact) ? flags.artifact : join(root, flags.artifact);
  if (!existsSync(artifact) || !statSync(artifact).isFile() || statSync(artifact).size === 0) throw new LedgerError(`artifact missing or empty: ${flags.artifact}`);
  if (statSync(artifact).mtimeMs < Date.parse(lock.approved.ts)) throw new LedgerError(`artifact ${flags.artifact} is older than the contract. Produce it from this task's work.`);
  task.evidence[itemId] = { artifact: flags.artifact, sha: createHash("sha256").update(readFileSync(artifact)).digest("hex"), note: flags.note, tree: fingerprint(root), ts: now() };
  saveTask(root, task);
  return `PASS ${itemId}`;
}

function cmdStatus(root, { positional, flags }) {
  if (positional[0]) {
    const task = loadTask(root, positional[0]);
    const text = formatTask(root, task);
    const open = task.status === "proposed" ? task.spec.items : unproven(task, specOf(root, task));
    return { text, code: open.length ? 1 : 0 };
  }
  const tasks = listTasks(root).filter((t) => flags.all || !["done", "abandoned"].includes(t.status));
  return tasks.length ? tasks.map((t) => formatTask(root, t)).join("\n") : "no open tasks";
}

function cmdLog(root, { positional }) {
  const [id, note] = positional;
  if (!note) throw new LedgerError("usage: log <task> <note>");
  const task = loadTask(root, id);
  task.log.push({ ts: now(), note });
  saveTask(root, task);
  return `${id}: logged`;
}

function cmdBlock(root, { positional }) {
  const [id, reason] = positional;
  if (!reason) throw new LedgerError("usage: block <task> <reason>");
  const task = loadTask(root, id);
  if (task.status !== "running") throw new LedgerError(`${task.id} is ${task.status}`);
  task.status = "blocked";
  task.blocked = reason;
  task.log.push({ ts: now(), note: `blocked: ${reason}` });
  saveTask(root, task);
  if (task.goal && tryGoal(root, task.goal)) return `${id}: blocked. Go on with the parts of goal ${task.goal} that do not depend on it, and report this part and its reason at the end. Only the owner resumes it: resume ${id}`;
  return `${id}: blocked. Tell the owner why and what you need from them. It runs again only when they type: resume ${id}\nEnd the reply with a Next block that gives that line, and \`release ${id}\` to abandon it.`;
}

function resume(root, id) {
  if (!id || !existsSync(taskPath(root, id))) return "No morpheus task to resume. Name it: resume <task>.";
  const task = loadTask(root, id);
  if (task.status !== "blocked") return `Morpheus task ${id} is ${task.status}, not blocked.`;
  if (task.pending) return `Morpheus task ${id} waits on an amendment. It applies when the owner types: approve ${task.pending.code}`;
  task.status = "running";
  task.blocked = null;
  task.gate = { blocks: 0, sig: "", stalled: false };
  task.log.push({ ts: now(), note: "resumed by the owner" });
  saveTask(root, task);
  return `The owner resumed ${id}. Its contract binds this session again.`;
}

function attach(root, id, sessionId) {
  if (!existsSync(taskPath(root, id))) return `No morpheus task ${id}. Nothing was attached.`;
  const task = loadTask(root, id);
  if (!["running", "blocked"].includes(task.status)) return `Morpheus task ${id} is ${task.status}. Nothing was attached.`;
  bind(root, sessionId, id);
  return `The owner attached this session to a morpheus contract. Only they can loosen it.\n${formatTask(root, task)}\n${renderSpec(specOf(root, task))}`;
}

function cmdDone(root, { positional }) {
  const task = loadTask(root, positional[0]);
  if (task.status !== "running") throw new LedgerError(`${task.id} is ${task.status}`);
  const spec = lockOf(root, task).spec;
  const tree = fingerprint(root);
  const parts = spec.lane === "goal" ? partsOf(root, task.id) : [];
  const problems = parts.filter((p) => p.status === "running").map((p) => `part ${p.id} is still running. Finish it or block it.`);
  for (const item of spec.items) {
    if (item.check !== "manual") {
      if (runCheck(root, task, item, tree) !== 0) problems.push(`${item.id} fails:\n${task.evidence[item.id].tail}`);
      continue;
    }
    const ev = task.evidence[item.id];
    const artifact = ev && (isAbsolute(ev.artifact) ? ev.artifact : join(root, ev.artifact));
    if (!ev) problems.push(`${item.id} has no evidence`);
    else if (!existsSync(artifact) || createHash("sha256").update(readFileSync(artifact)).digest("hex") !== ev.sha) problems.push(`${item.id}: artifact ${ev.artifact} is gone or changed since it was recorded`);
    else if (tree && ev.tree && ev.tree !== tree) {
      const moved = (tryGit(root, "diff", "--name-only", ev.tree, tree) ?? "").split("\n").filter(Boolean).slice(0, 8);
      problems.push(`${item.id} was proven before later edits (${moved.join(", ") || "tree changed"}). Prove it again.`);
    }
  }
  problems.push(...audit(root, spec));
  saveTask(root, task);
  if (problems.length) throw new LedgerError(`not done:\n- ${problems.join("\n- ")}`);
  task.status = "done";
  saveTask(root, task);
  if (configOf(root).receipt === "commit") {
    const evidence = Object.fromEntries(Object.entries(task.evidence).map(([k, { tail: _tail, ...rest }]) => [k, rest]));
    mkdirSync(join(root, ".morpheus", "tasks"), { recursive: true });
    writeFileSync(join(root, ".morpheus", "tasks", `${task.id}.json`), JSON.stringify({ id: task.id, spec, evidence, log: task.log }, null, 2) + "\n");
  }
  if (spec.lane === "goal") return `${task.id}: done, every criterion passes\n\n${receipt(root, task)}\n${parts.map((p) => `- part ${p.id}: ${p.status}${p.blocked ? ` (${p.blocked})` : ""}`).join("\n")}\n\nReport each part and every amendment. End the final reply with a Next block: what the owner types next.`;
  if (task.goal && tryGoal(root, task.goal)) return `${task.id}: done\n\n${receipt(root, task)}\n\nDeliver as the goal says (${spec.grants.delivery}), then run \`morpheus-ledger run ${task.goal}\` and go on with the next part. Do not stop to ask.`;
  return `${task.id}: done\n\n${receipt(root, task)}\n\nDeliver as the contract says (${spec.grants.delivery}). End the final reply with a Next block: what the owner types next.`;
}

function cmdReceipt(root, { positional }) {
  return receipt(root, loadTask(root, positional[0]));
}

function rulesPath(root) {
  return join(root, ".morpheus", "guards.json");
}

function factsPath(root) {
  return join(root, ".morpheus", "facts.md");
}

function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return fallback;
  }
}

function loadRules(root) {
  const rules = readJson(rulesPath(root), []);
  return Array.isArray(rules) ? rules : [];
}

function loadFacts(root) {
  return existsSync(factsPath(root)) ? readFileSync(factsPath(root), "utf8").split("\n").filter(Boolean) : [];
}

function staleRule(root, rule) {
  const last = readJson(join(stateDir(root), "rule-hits.json"), {})[rule.pattern] ?? rule.added;
  return Date.now() - Date.parse(last) > RULE_TTL_DAYS * DAY;
}

function suggestionAt(root, n) {
  const row = learn.suggestions(dataDir(root), root)[Number(n) - 1];
  if (!row) throw new LedgerError(`no suggestion ${n}. Run \`morpheus-ledger learnings\`.`);
  return row;
}

function offer(root, proposal, text) {
  const code = createHash("sha256").update(JSON.stringify(proposal)).digest("hex").slice(0, 4);
  const path = join(stateDir(root), "offers.json");
  writeAtomic(path, JSON.stringify({ ...readJson(path, {}), [code]: proposal }, null, 2) + "\n");
  return `${text}\n\nShow the owner. It applies when they type: promote ${code}`;
}

function cmdRule(root, { flags }) {
  const { pattern, action, why } = flags;
  if (typeof pattern !== "string" || typeof why !== "string" || !["ask", "deny"].includes(action)) throw new LedgerError('usage: rule --pattern "<regex>" --action ask|deny --why "<one line>" (--from <suggestion> | --sample "<command>")');
  let re;
  try {
    re = new RegExp(pattern);
  } catch (e) {
    throw new LedgerError(`bad pattern: ${e.message}`);
  }
  const from = flags.from ? suggestionAt(root, flags.from) : null;
  const sample = from?.sample ?? (typeof flags.sample === "string" ? flags.sample : null);
  if (!sample) throw new LedgerError("a rule needs the command it is meant to catch: --from a suggestion that recorded one, or --sample");
  if (!re.test(sample)) throw new LedgerError(`the pattern does not fire on the recorded command: ${sample}`);
  const benign = BENIGN.find((cmd) => re.test(cmd));
  if (benign) throw new LedgerError(`the pattern also fires on \`${benign}\`. Narrow it.`);
  return offer(root, { kind: "rule", rule: { pattern, action, why }, key: from?.key ?? null }, `Rule for this repo: ${action} any command matching /${pattern}/\n  because: ${why}\n  fires on: ${sample}`);
}

function cmdFact(root, { positional, flags }) {
  const line = String(positional[0] ?? "").trim();
  if (!line || line.includes("\n") || line.length > 200) throw new LedgerError('usage: fact "<one line, 200 characters at most>" [--from <suggestion>] [--replace <line number>]');
  const facts = loadFacts(root);
  const replace = flags.replace ? Number(flags.replace) : null;
  if (replace !== null && !facts[replace - 1]) throw new LedgerError(`no fact ${flags.replace}`);
  if (replace === null && facts.length >= FACTS_CAP) throw new LedgerError(`facts.md holds ${FACTS_CAP} lines. Replace one with --replace <line number>:\n${facts.map((f, i) => `${i + 1}. ${f}`).join("\n")}`);
  const key = flags.from ? suggestionAt(root, flags.from).key : null;
  return offer(root, { kind: "fact", line, replace, key }, `Fact for this repo${replace ? `, replacing "${facts[replace - 1]}"` : ""}:\n  ${line}`);
}

function promote(root, code) {
  const path = join(stateDir(root), "offers.json");
  const { [code]: p, ...rest } = readJson(path, {});
  if (!p) return `No morpheus rule or fact has the code ${code}. Nothing changed.`;
  if (p.kind === "rule") writeAtomic(rulesPath(root), JSON.stringify([...loadRules(root), { ...p.rule, added: now() }], null, 2) + "\n");
  else {
    const facts = loadFacts(root);
    if (p.replace) facts[p.replace - 1] = p.line;
    else facts.push(p.line);
    writeAtomic(factsPath(root), facts.join("\n") + "\n");
  }
  writeAtomic(path, JSON.stringify(rest, null, 2) + "\n");
  if (p.key) {
    const n = learn.suggestions(dataDir(root), root).findIndex((r) => r.key === p.key) + 1;
    if (n) learn.resolve(dataDir(root), root, n, "promoted");
  }
  return `The owner promoted a ${p.kind} for this repo: ${p.kind === "rule" ? `${p.rule.action} /${p.rule.pattern}/` : p.line}. It is in .morpheus/ and can be committed.`;
}

function dropRule(root, n) {
  const rules = loadRules(root);
  if (!rules[n - 1]) return `No morpheus rule ${n}. Nothing changed.`;
  writeAtomic(rulesPath(root), JSON.stringify(rules.filter((_, i) => i !== n - 1), null, 2) + "\n");
  return `The owner dropped rule ${n}: /${rules[n - 1].pattern}/.`;
}

function cmdLearnings(root) {
  const rows = learn.suggestions(dataDir(root), root);
  const rules = loadRules(root);
  const facts = loadFacts(root);
  return [
    rows.length ? `Recurring patterns. The owner can type \`dismiss <n>\`.\n${rows.map((r, i) => `${i + 1}. [${r.kind}] ${r.key}  seen ${r.count} times in ${r.sessions.length} sessions\n   ${r.insight}${r.sample ? `\n   command: ${r.sample}` : ""}`).join("\n")}` : "no recurring patterns yet",
    ...(rules.length ? [`Rules in this repo. The owner can type \`drop-rule <n>\`.\n${rules.map((r, i) => `${i + 1}. ${r.action} /${r.pattern}/  ${r.why}${staleRule(root, r) ? `  (no hits in ${RULE_TTL_DAYS} days, suggest dropping it)` : ""}`).join("\n")}`] : []),
    ...(facts.length ? [`Facts in this repo (${facts.length} of ${FACTS_CAP}).\n${facts.map((f, i) => `${i + 1}. ${f}`).join("\n")}`] : []),
  ].join("\n\n");
}

function matchRule(root, cmd) {
  const rule = loadRules(root).find((r) => {
    try {
      return new RegExp(r.pattern).test(cmd);
    } catch {
      return false;
    }
  });
  if (!rule) return null;
  const path = join(stateDir(root), "rule-hits.json");
  writeAtomic(path, JSON.stringify({ ...readJson(path, {}), [rule.pattern]: now() }) + "\n");
  return rule;
}

function sweep(root) {
  const cutoff = Date.now() - KEEP_DAYS * DAY;
  const tasks = new Map(listTasks(root).map((t) => [t.id, t]));
  const sessions = join(stateDir(root), "sessions");
  for (const name of existsSync(sessions) ? readdirSync(sessions) : []) {
    const p = join(sessions, name);
    const task = tasks.get(readFileSync(p, "utf8").trim());
    if (statSync(p).mtimeMs < cutoff && (!task || ["done", "abandoned"].includes(task.status))) unbind(root, name);
  }
  for (const task of tasks.values()) {
    if (!["done", "abandoned"].includes(task.status) || Date.parse(task.updated) > cutoff) continue;
    rmSync(taskPath(root, task.id), { force: true });
    rmSync(lockPath(root, task.id), { force: true });
  }
}

function approve(root, codes, away, sessionId) {
  const tasks = listTasks(root);
  const lines = [];
  const done = [];
  for (const code of codes) {
    const fresh = tasks.find((t) => t.status === "proposed" && t.code === code);
    const amended = tasks.find((t) => t.pending?.code === code);
    const task = fresh ?? amended;
    if (!task) {
      lines.push(`No morpheus proposal has the code ${code}. Nothing was approved.`);
      continue;
    }
    const spec = fresh ? task.spec : task.pending.spec;
    if (away || spec.lane === "goal") spec.grants.autonomy = "away";
    const approved = fresh ? { ts: now(), session: sessionId ?? "unknown" } : lockOf(root, task).approved;
    writeLock(root, task, spec, approved);
    if (amended) {
      task.amendments = (task.amendments ?? 0) + 1;
      task.log.push({ ts: now(), note: `amended (owner approved ${code}): ${task.pending.reason}` });
    }
    task.pending = null;
    task.status = "running";
    task.blocked = null;
    saveTask(root, task);
    done.push(task.id);
    lines.push(`The owner approved ${task.id}. The contract is locked${away ? " with autonomy" : ""}.`);
  }
  const current = boundTask(root, sessionId).task?.id;
  if (done.length && !done.includes(current)) bind(root, sessionId, done[0]);
  return lines.join("\n");
}

function hookPrompt(root, input) {
  const prompt = String(input.prompt ?? "").trim();
  const approval = /^approve((?:\s+[0-9a-f]{4})+)(\s+away)?$/i.exec(prompt);
  if (approval) return approve(root, approval[1].trim().toLowerCase().split(/\s+/), Boolean(approval[2]), input.session_id);
  const release = /^release(?:\s+(\S+))?$/i.exec(prompt);
  if (release) {
    const id = release[1] ?? boundTask(root, input.session_id).task?.id;
    unbind(root, input.session_id);
    if (!id || !existsSync(taskPath(root, id))) return "Morpheus released this session.";
    const task = loadTask(root, id);
    if (task.status !== "done") task.status = "abandoned";
    saveTask(root, task);
    return `Morpheus released ${id}. Its contract no longer binds this session.`;
  }
  const attached = /^attach\s+(\S+)$/i.exec(prompt);
  if (attached) return attach(root, attached[1], input.session_id);
  const resumed = /^resume(?:\s+(\S+))?$/i.exec(prompt);
  if (resumed) return resume(root, resumed[1] ?? boundTask(root, input.session_id).task?.id);
  const promoted = /^promote\s+([0-9a-f]{4})$/i.exec(prompt);
  if (promoted) return promote(root, promoted[1].toLowerCase());
  const dismissed = /^dismiss\s+(\d+)$/i.exec(prompt);
  if (dismissed) {
    const row = learn.resolve(dataDir(root), root, Number(dismissed[1]), "dismissed");
    return row ? `The owner dismissed the morpheus suggestion "${row.key}". Do not raise it again.` : `No morpheus suggestion ${dismissed[1]}. Nothing changed.`;
  }
  const dropped = /^drop-rule\s+(\d+)$/i.exec(prompt);
  if (dropped) return dropRule(root, Number(dropped[1]));
  const correction = learn.correctionOf(prompt);
  if (correction) learn.record(dataDir(root), { kind: "correction", repo: root, insight: correction, session: input.session_id });
  const { task } = boundTask(root, input.session_id);
  if (task && (task.gate.blocks || task.gate.stalled)) {
    task.gate = { ...task.gate, blocks: 0, stalled: false };
    saveTask(root, task);
  }
  return "";
}

function hookSessionStart(root, input) {
  const lines = [];
  const b = boundTask(root, input.session_id);
  if (b.broken) lines.push(b.broken);
  else if (b.task) lines.push(`This session is bound to a morpheus contract. It was approved by the owner and only they can loosen it.\n${formatTask(root, b.task)}\n${renderSpec(b.spec)}`);
  else {
    const open = listTasks(root).filter((t) => ["running", "blocked"].includes(t.status));
    if (open.length) lines.push(`Morpheus tasks open in this repo: ${open.map((t) => `${t.id} (${t.status}${t.blocked ? `: ${t.blocked}` : ""})`).join(", ")}. This session is not bound to any of them. To pick one up, ask the owner to type \`attach <id>\`. A blocked task runs again only when the owner types \`resume <id>\`.`);
  }
  const nudge = learn.digest(dataDir(root), root, join(stateDir(root), "suggested-on"));
  if (nudge) lines.push(nudge);
  const facts = loadFacts(root);
  if (facts.length) lines.push(`Facts the owner recorded for this repo:\n${facts.map((f) => `- ${f}`).join("\n")}`);
  return lines.length ? JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: lines.join("\n\n") } }) : "";
}

function decision(kind, reason) {
  return JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: kind, permissionDecisionReason: reason } });
}

function gated(root, input, b, hit) {
  if (!hit) return "";
  const g = b.spec.grants;
  const allowed = hit.cls === "merge" ? g.merge && b.task.status === "done" : g.allow.includes(hit.cls);
  if (allowed) return "";
  const need = hit.cls === "merge" ? "a merge grant and a task that is done" : `the "${hit.cls}" grant`;
  learn.record(dataDir(root), { key: `guard: ${hit.cls} ${hit.why}`, kind: "guard", repo: root, insight: `blocked ${hit.why} under ${b.task.id}`, session: input.session_id, sample: input.tool_input?.command });
  return decision(g.autonomy === "away" ? "deny" : "ask", `Morpheus: ${hit.why} needs ${need}, and contract ${b.task.id} does not record it. Only the owner can add it.`);
}

function hookPreToolUse(root, input) {
  const tool = input.tool_name ?? "";
  const b = boundTask(root, input.session_id);
  const live = b.task && ["running", "blocked"].includes(b.task.status);

  if (tool === "Bash") {
    const cmd = String(input.tool_input?.command ?? "");
    if (/(?:morpheus-ledger|ledger\.mjs["']?)\s+propose\b/.test(cmd) && !/\s--goal\s/.test(cmd) && !live) bind(root, input.session_id, PENDING);
    let branch;
    const ctx = {
      delivery: b.spec?.grants.delivery ?? "commit",
      get branch() {
        return (branch ??= currentBranch(root));
      },
      get trunk() {
        return trunk(root);
      },
    };
    const hit = classifyCommand(cmd, ctx);
    if (hit?.cls === "protected") return decision("deny", `Morpheus: ${hit.why}. The ledger is the interface.`);
    if (b.broken) return decision("deny", b.broken);
    const rule = matchRule(root, cmd);
    if (rule) return decision(rule.action === "deny" || b.spec?.grants.autonomy === "away" ? "deny" : "ask", `Morpheus rule for this repo: ${rule.why}`);
    if (!b.task || (!live && hit?.cls !== "merge")) return "";
    return gated(root, input, b, hit);
  }

  if (tool.startsWith("mcp__")) return live ? gated(root, input, b, classifyMcp(tool)) : "";

  const file = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  if (!file) return "";
  const abs = real(isAbsolute(file) ? file : resolve(input.cwd ?? root, file));
  if (under(abs, stateDir(root)) || under(abs, real(join(dataDir(root), "locks")))) return decision("deny", "Morpheus: contracts and evidence are written only by the ledger.");
  let near = dirname(abs);
  while (!existsSync(near) && near !== dirname(near)) near = dirname(near);
  const fileRoot = findRoot(near);
  const rel = relative(stateDir(fileRoot) === stateDir(root) ? fileRoot : root, abs).split("\\").join("/");
  if (outside(rel)) return "";
  if (rel.startsWith(".morpheus/goals/")) return decision("deny", "Morpheus: a goal's progress file is written only by the ledger. It updates when a criterion or a part changes state.");
  if (rel === ".morpheus/guards.json" || rel === ".morpheus/facts.md") return decision("deny", "Morpheus: this repo's rules and facts change only when the owner types `promote <code>`. Propose one with `morpheus-ledger rule` or `morpheus-ledger fact`.");
  if (b.broken) return decision("deny", b.broken);
  if (b.pending) return decision("deny", "Morpheus: a contract awaits the owner's approval. Show it to them and wait for `approve <code>`. They can type `release` to drop it.");
  if (!live) return "";
  const secret = gated(root, input, b, classifyPath(rel));
  if (secret) return secret;
  if (/^\.morpheus\/designs\/[^/]+\.md$/.test(rel)) return "";
  const violation = pathViolation(rel, b.spec, existsSync(abs));
  return violation ? decision("deny", `Morpheus: ${violation} for contract ${b.task.id}. Stay inside the contract, or run \`morpheus-ledger amend ${b.task.id} --reason "<why>" ...\` and ask the owner.`) : "";
}

function hookStop(root, input) {
  const b = boundTask(root, input.session_id);
  if (b.broken) return input.stop_hook_active ? "" : JSON.stringify({ decision: "block", reason: b.broken });
  let { task, spec } = b;
  if (task?.goal && task.status !== "running") {
    const goal = tryGoal(root, task.goal);
    if (goal) {
      task = partsOf(root, task.goal).find((t) => t.status === "running") ?? goal.task;
      spec = specOf(root, task);
      bind(root, input.session_id, task.id);
    }
  }
  if (task?.status === "done") {
    const next = listTasks(root).find((t) => t.status === "running" && tryLock(root, t)?.approved.session === input.session_id);
    if (!next) return "";
    bind(root, input.session_id, next.id);
    return JSON.stringify({ decision: "block", reason: `Morpheus: ${task.id} is done. The owner approved ${next.id} in the same queue, and this session is now bound to it.\n${formatTask(root, next)}\n${renderSpec(specOf(root, next))}` });
  }
  if (!task || task.status !== "running") return "";
  const open = unproven(task, spec);
  const violations = audit(root, spec);
  const parts = spec.lane === "goal" ? partsOf(root, task.id) : [];
  const sig = `${spec.items.length - open.length}:${violations.length}:${parts.map((p) => p.status).join()}`;
  const gate = task.gate.sig === sig ? task.gate : { blocks: 0, sig, stalled: false };
  const cap = spec.grants.autonomy === "away" ? 3 : 1;
  if (gate.blocks >= cap) {
    if (!gate.stalled) learn.record(dataDir(root), { key: `stall: ${spec.lane} lane`, kind: "stall", repo: root, insight: `${task.id} stopped with ${open.length} unproven`, session: input.session_id });
    task.gate = { ...gate, stalled: true };
    saveTask(root, task);
    return "";
  }
  task.gate = { ...gate, blocks: gate.blocks + 1 };
  saveTask(root, task);
  const say = [];
  if (spec.lane === "goal") {
    if (open.length) say.push(`criteria not met: ${open.map((i) => i.id).join(", ")}. Parts so far: ${parts.map((p) => `${p.id} ${p.status}${p.blocked ? ` (${p.blocked})` : ""}`).join("; ") || "none"}. Re-check with \`morpheus-ledger run ${task.id}\`, then propose the next part with \`morpheus-ledger propose "<title>" --goal ${task.id} ...\`. It locks without the owner, so do not stop to ask.`);
    if (violations.length) say.push(`outside the goal: ${violations.join("; ")}. Revert those.`);
    if (!say.length) say.push(`every criterion is proven. Finish with \`morpheus-ledger done ${task.id}\`.`);
    return JSON.stringify({ decision: "block", reason: `Morpheus goal ${task.id}: ${say.join(" ")} When every remaining part is blocked, run \`morpheus-ledger block ${task.id} "<what is blocked and why>"\` and report to the owner.` });
  }
  if (open.length) say.push(`unproven items: ${open.map((i) => i.id).join(", ")}. Run \`morpheus-ledger run ${task.id}\` and pass manual items with an artifact.`);
  if (violations.length) say.push(`outside the contract: ${violations.join("; ")}. Revert those, or amend${task.goal ? "" : " and ask the owner"}.`);
  if (!say.length) say.push(`every item is proven. Finish with \`morpheus-ledger done ${task.id}\`.`);
  const stuck = task.goal ? `If this part cannot pass, run \`morpheus-ledger block ${task.id} "<reason>"\` and go on with the next part of goal ${task.goal}.` : `If you cannot go on without the owner, run \`morpheus-ledger block ${task.id} "<reason>"\` and tell them. Only they can resume it.`;
  return JSON.stringify({ decision: "block", reason: `Morpheus contract ${task.id}: ${say.join(" ")} ${stuck}` });
}

function hookFailure(root, input) {
  if (input.is_interrupt) return "";
  const error = input.error ?? input.reason ?? "";
  const denied = input.hook_event_name === "PermissionDenied";
  const key = denied ? learn.deniedKey(input.tool_name, input.tool_input) : learn.failureKey(input.tool_name, input.tool_input, error);
  learn.record(dataDir(root), { key, kind: denied ? "denied" : "failure", repo: root, insight: String(error).trim().split("\n")[0], session: input.session_id, sample: input.tool_input?.command });
  return "";
}

const HOOKS = {
  SessionStart: hookSessionStart,
  UserPromptSubmit: hookPrompt,
  PreToolUse: hookPreToolUse,
  PostToolUseFailure: hookFailure,
  PermissionDenied: hookFailure,
  Stop: hookStop,
  SessionEnd: (root) => (learn.prune(dataDir(root)), sweep(root), ""),
};

function hasRules(cwd) {
  for (let dir = cwd; dir; dir = dirname(dir)) {
    if (existsSync(join(dir, ".morpheus", "guards.json"))) return true;
    if (existsSync(join(dir, ".git")) || dir === dirname(dir)) return false;
  }
  return false;
}

function idle(event, raw, input) {
  const data = process.env.CLAUDE_PLUGIN_DATA;
  if (!data || !input.session_id || !["PreToolUse", "Stop"].includes(event)) return false;
  if (existsSync(join(data, "sessions", String(input.session_id).replace(/[^\w-]/g, "_")))) return false;
  if (event === "Stop") return true;
  if (/morpheus|ledger|\/locks\/|learnings\.jsonl/i.test(raw)) return false;
  return input.tool_name !== "Bash" || !hasRules(input.cwd);
}

function cmdHook(root, { positional }) {
  const fn = HOOKS[positional[0]];
  if (!fn) throw new LedgerError(`unknown hook ${positional[0]}`);
  let input = {};
  let raw = "";
  try {
    raw = readFileSync(0, "utf8");
    input = JSON.parse(raw);
  } catch {}
  if (idle(positional[0], raw, input)) return "";
  try {
    root = sessionRoot(findRoot(input.cwd ?? root), input.session_id);
    if (!repoInfo(root)) return "";
    rememberDataDir(root);
    return fn(root, { hook_event_name: positional[0], ...input });
  } catch (e) {
    process.stderr.write(`morpheus hook ${positional[0]}: ${e.message}\n`);
    const isBound = input.session_id && existsSync(sessionRootPath(root, input.session_id));
    if (!isBound) return "";
    const reason = `Morpheus hook failed (${e.message}) in a session bound to a contract. Stop and tell the owner.`;
    if (positional[0] === "PreToolUse") return decision("deny", reason);
    if (positional[0] === "Stop" && !input.stop_hook_active) return JSON.stringify({ decision: "block", reason });
    return "";
  }
}

const COMMANDS = {
  init: cmdInit,
  propose: cmdPropose,
  amend: cmdAmend,
  run: cmdRun,
  pass: cmdPass,
  status: cmdStatus,
  log: cmdLog,
  block: cmdBlock,
  done: cmdDone,
  receipt: cmdReceipt,
  learnings: cmdLearnings,
  rule: cmdRule,
  fact: cmdFact,
  hook: cmdHook,
};

export const COMMAND_NAMES = Object.keys(COMMANDS);

export function main(argv, cwd = process.cwd()) {
  const [name, ...rest] = argv;
  const fn = COMMANDS[name];
  if (!fn) return { text: `usage: morpheus-ledger <${Object.keys(COMMANDS).filter((c) => c !== "hook").join("|")}>`, code: 2 };
  try {
    const out = fn(name === "hook" ? cwd : findRoot(cwd), parseFlags(rest));
    return typeof out === "string" ? { text: out, code: 0 } : out;
  } catch (e) {
    if (e instanceof LedgerError) return { text: e.message, code: 1 };
    throw e;
  }
}

if (process.argv[1] && real(resolve(process.argv[1])) === real(new URL(import.meta.url).pathname)) {
  const { text, code } = main(process.argv.slice(2));
  if (text) process.stdout.write(text + "\n");
  process.exit(code);
}
